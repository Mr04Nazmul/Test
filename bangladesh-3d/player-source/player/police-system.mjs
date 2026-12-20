// Fictional Police NPC system. Owns game rules only; caller owns world movement and UI.
const EPS = 1e-6;
const ACTIVE_REPORTS = new Set(['waiting', 'responding', 'questioning', 'payment-requested','working']);
const ACTIVE_ARRESTS = new Set(['pursuing', 'escorting']);
const flatten = (v) => v && Number.isFinite(v.x) && Number.isFinite(v.z)
  ? {x: v.x, z: v.z, ...(Number.isFinite(v.y)?{y:v.y}:{})} : null;
const squaredDistance = (a, b) => (a.x - b.x)**2 + (a.z - b.z)**2;
const inCircle = (a, b, r) => squaredDistance(a, b) <= r*r;
const normalizedId = (v) => typeof v === 'string' && v.trim() ? v.trim() : null;
const number = (v, fallback, min = 0) => Number.isFinite(v) ? Math.max(min, v) : fallback;
const ok = (data = {}) => ({ok:true, ...data});
const reject = (reason) => ({ok:false, reason});

export const MIN_POLICE_CALL_SECONDS = 600;
export const DEFAULT_POLICE_CRIMES = Object.freeze(['assault', 'theft', 'vandalism']);

export function createPoliceSystem(options = {}) {
  const cfg = {
    delaySeconds: number(options.delaySeconds, MIN_POLICE_CALL_SECONDS, MIN_POLICE_CALL_SECONDS),
    witnessRadius: number(options.witnessRadius, 14),
    stationRadius: number(options.stationRadius, 9),
    stationOfficerRadius: number(options.stationOfficerRadius, 24),
    interactionRadius: number(options.interactionRadius, 2.2),
    arrestRadius: number(options.arrestRadius, 1.8),
    stationArrivalRadius: number(options.stationArrivalRadius, 1.8),
    routineFeeTaka: Math.floor(number(options.routineFeeTaka, 200)),
    witnessFovDegrees: Math.min(360, number(options.witnessFovDegrees, 125)),
    maxCallLifetimeSeconds: number(options.maxCallLifetimeSeconds, 1_800),
    inspectionSeconds: number(options.inspectionSeconds, 5),
    crimes: new Set(options.crimeTypes ?? DEFAULT_POLICE_CRIMES),
  };
  let elapsedSeconds = 0;
  let serial = 0;
  const reports = [];
  const arrests = [];
  const events = [];
  const processedCrimes = new Set();
  const emit = (type, data) => events.push({type, atSeconds: elapsedSeconds, ...data});
  const lookup = (arr, id) => arr.find(x => x.id === id);
  const worldOfficers = (world) => (world?.officers ?? []).map(o => ({...o, id: normalizedId(o.id), position: flatten(o.position)}))
    .filter(o => o.id && o.position && o.available !== false);
  const worldSuspect = (world, id) => flatten(world?.getSuspectPosition?.(id) ?? (id === 'player' ? world?.playerPosition : null));
  const worldCaller = (world, report) => worldSuspect(world, report.callerId);
  const stationPos = (world) => flatten(world?.stationPosition);
  const acting = (world, officer) => world?.canControlOfficer?.(officer.id) !== false;
  const officerBusy = (id) => arrests.some(a => a.officerId === id && ACTIVE_ARRESTS.has(a.state))
    || reports.some(r => r.officerId === id && ['responding','questioning','payment-requested','working'].includes(r.state));
  const freedFor = (id) => !arrests.some(a => a.officerId === id && ACTIVE_ARRESTS.has(a.state));

  function callPolice(input = {}) {
    const position = flatten(input.position);
    if (!position) return reject('invalid-report-position');
    const callerId = normalizedId(input.callerId) ?? 'player';
    const inFlight = reports.find(r => r.callerId === callerId && ACTIVE_REPORTS.has(r.state));
    if (inFlight) return reject('pending-report-exists');
    const severity = input.severity === 'urgent' ? 'urgent' : 'routine';
    const report = {id:`report-${++serial}`, callerId, position, severity, state:'waiting',
      incident: String(input.incident ?? 'incident').slice(0, 120), requestedAt:elapsedSeconds,
      eligibleAt:elapsedSeconds + cfg.delaySeconds, officerId:null, feeTaka:0};
    reports.push(report);
    emit('police-call-logged', {reportId:report.id, eligibleAt:report.eligibleAt});
    return ok({reportId:report.id, eligibleAt:report.eligibleAt});
  }

  function canWitness(o, p, world) {
    if (!inCircle(o.position, p, cfg.witnessRadius)) return false;
    if (world?.hasLineOfSight?.(o.id, p) === false) return false;
    const f = flatten(o.forward);
    const d = {x:p.x-o.position.x, z:p.z-o.position.z};
    const len = Math.hypot(d.x,d.z) * (f ? Math.hypot(f.x,f.z) : 0);
    return !f || len < EPS || (d.x*f.x+d.z*f.z)/len >= Math.cos(cfg.witnessFovDegrees*Math.PI/360);
  }

  function reportCrime(input = {}, world = {}) {
    const position = flatten(input.position);
    const crimeId = normalizedId(input.id);
    const suspectId = normalizedId(input.suspectId) ?? 'player';
    if (!crimeId || !position || !cfg.crimes.has(input.type)) return reject('invalid-crime');
    if (processedCrimes.has(crimeId)) return reject('duplicate-crime');
    processedCrimes.add(crimeId);
    if (arrests.some(a => a.suspectId === suspectId && ACTIVE_ARRESTS.has(a.state))) return reject('arrest-in-progress');
    const station = stationPos(world);
    if (!station) return reject('station-unavailable');
    // Proper station interiors should provide isInsideStation; circle is a fallback only.
    const insideStation = world.isInsideStation ? world.isInsideStation({...position}) === true
      : inCircle(position, station, cfg.stationRadius);
    const eligible = worldOfficers(world)
      .filter(o => acting(world,o) && freedFor(o.id) && (insideStation
        ? inCircle(o.position,station,cfg.stationOfficerRadius) || canWitness(o,position,world)
        : canWitness(o,position,world)))
      .sort((a,b) => squaredDistance(a.position,position)-squaredDistance(b.position,position) || a.id.localeCompare(b.id));
    const officer = eligible[0];
    if (!officer) return reject('not-witnessed');
    for (const r of reports.filter(r => r.officerId === officer.id && ACTIVE_REPORTS.has(r.state))) {
      r.state = 'waiting';
      r.officerId = null; r.inspectStartedAt=null;
      emit('police-call-reassigned', {reportId:r.id});
    }
    const arrest = {id:`arrest-${++serial}`, crimeId, suspectId, officerId:officer.id, state:'pursuing',
      lastKnownPosition:position, station, startedAt:elapsedSeconds};
    arrests.push(arrest);
    emit('police-arrest-started', {arrestId:arrest.id, officerId:officer.id, suspectId, insideStation});
    return ok({arrestId:arrest.id, officerId:officer.id});
  }

  function officerDialogue(input = {}, world = {}) {
    const report = lookup(reports,input.reportId);
    const officer = worldOfficers(world).find(o => o.id === input.officerId && acting(world,o));
    const caller = report && worldCaller(world,report);
    if (!report || !officer || officer.id !== report.officerId || !caller ||
      !inCircle(officer.position,caller,cfg.interactionRadius)) return reject('officer-not-in-range');
    if (report.state === 'questioning' && input.action === 'explain') {
      if (report.severity === 'urgent' || cfg.routineFeeTaka === 0) {
        report.state='working'; report.paidTaka=0;
        emit('police-case-started',{reportId:report.id,officerId:officer.id,paidTaka:0});
      } else {
        report.state='payment-requested';
        report.feeTaka=cfg.routineFeeTaka;
        emit('police-requests-unofficial-payment',{reportId:report.id,officerId:officer.id,amountTaka:report.feeTaka});
      }
      return ok({state:report.state});
    }
    if (report.state !== 'payment-requested') return reject('unexpected-dialogue');
    if (input.action === 'refuse') {
      report.state='declined';
      emit('police-case-declined',{reportId:report.id,officerId:officer.id});
      return ok({state:report.state});
    }
    if (input.action !== 'pay') return reject('unexpected-dialogue');
    if (world.debitTaka?.(report.callerId,report.feeTaka) !== true) return reject('insufficient-taka');
    report.state='working'; report.paidTaka=report.feeTaka;
    emit('police-case-started',{reportId:report.id,officerId:officer.id,paidTaka:report.feeTaka});
    return ok({state:report.state});
  }

  function tick(dtSeconds, world = {}) {
    const intents = [];
    if (world.paused === true) return intents;
    if (!Number.isFinite(dtSeconds) || dtSeconds < 0) throw new RangeError('dtSeconds must be a finite non-negative elapsed gameplay duration');
    elapsedSeconds += dtSeconds;
    const officers = worldOfficers(world).filter(o => acting(world,o));
    const officerById = (id) => officers.find(o => o.id===id);
    for (const arrest of arrests.filter(a => ACTIVE_ARRESTS.has(a.state))) {
      const officer = officerById(arrest.officerId);
      if (!officer) {
        arrest.state='interrupted';
        emit('police-arrest-interrupted',{arrestId:arrest.id,suspectId:arrest.suspectId});
        continue;
      }
      const suspect = worldSuspect(world,arrest.suspectId);
      if (arrest.state === 'pursuing') {
        if (suspect && inCircle(officer.position,suspect,cfg.arrestRadius) &&
          world.hasLineOfSight?.(officer.id,suspect) !== false &&
          world.canArrest?.(officer.id,arrest.suspectId) !== false) {
          arrest.state='escorting';
          emit('police-suspect-detained',{arrestId:arrest.id,officerId:officer.id,suspectId:arrest.suspectId});
        } else {
          if (suspect && world.hasLineOfSight?.(officer.id,suspect) !== false) arrest.lastKnownPosition=suspect;
          intents.push({type:'pursue',officerId:officer.id,suspectId:arrest.suspectId,target:{...arrest.lastKnownPosition}});
        }
      }
      if (arrest.state === 'escorting') {
        if (suspect && inCircle(suspect,arrest.station,cfg.stationArrivalRadius)
          && inCircle(officer.position,arrest.station,cfg.stationArrivalRadius)) {
          arrest.state='at-station';
          emit('police-suspect-at-station',{arrestId:arrest.id,officerId:officer.id,suspectId:arrest.suspectId});
        } else {
          intents.push({type:'escort',officerId:officer.id,suspectId:arrest.suspectId,target:{...arrest.station}});
        }
      }
    }
    for (const report of reports.filter(r => ACTIVE_REPORTS.has(r.state))) {
      if (elapsedSeconds-report.eligibleAt > cfg.maxCallLifetimeSeconds) {
        report.state='expired';
        emit('police-call-expired',{reportId:report.id});
        continue;
      }
      if (report.officerId && !officerById(report.officerId)) {
        report.state='waiting'; report.officerId=null; report.feeTaka=0; report.inspectStartedAt=null;
      }
      if (report.state === 'waiting') {
        if (elapsedSeconds < report.eligibleAt) continue;
        const officer = officers.filter(o => !officerBusy(o.id))
          .sort((a,b) => squaredDistance(a.position,report.position) - squaredDistance(b.position,report.position) || a.id.localeCompare(b.id))[0];
        if (!officer) continue;
        report.officerId=officer.id; report.state='responding';
        emit('police-dispatched',{reportId:report.id,officerId:officer.id});
      }
      if (report.state === 'responding') {
        const officer = officerById(report.officerId);
        const caller = worldCaller(world,report);
        if (caller && inCircle(officer.position,caller,cfg.interactionRadius) &&
          inCircle(officer.position,report.position,cfg.interactionRadius * 2) &&
          world.hasLineOfSight?.(officer.id,caller) !== false) {
          report.state=report.paidTaka>0 ? 'working' : 'questioning';
          emit(report.state==='working'?'police-case-resumed':'police-asks-what-happened',{reportId:report.id,officerId:officer.id});
        } else {
          intents.push({type:'respond',officerId:officer.id,reportId:report.id,target:{...report.position}});
        }
      }
      if (report.state === 'working') {
        const officer=officerById(report.officerId);
        if (inCircle(officer.position,report.position,cfg.interactionRadius)) {
          report.inspectStartedAt ??= elapsedSeconds;
          if (elapsedSeconds-report.inspectStartedAt >= cfg.inspectionSeconds) {
            report.state='resolved';
            emit('police-case-investigated',{reportId:report.id,officerId:officer.id,incident:report.incident,position:{...report.position}});
            continue;
          }
        } else report.inspectStartedAt=null;
        intents.push({type:'investigate',officerId:officer.id,reportId:report.id,target:{...report.position}});
      }
      if (report.state === 'questioning' || report.state === 'payment-requested') {
        const caller=worldCaller(world,report);
        intents.push({type:'speak',officerId:report.officerId,reportId:report.id,target:caller?{...caller}:{...report.position}});
      }
    }
    return intents;
  }
  function drainEvents() { return events.splice(0); }
  function snapshot() { return structuredClone({elapsedSeconds,reports,arrests}); }
  return {callPolice,reportCrime,officerDialogue,tick,drainEvents,snapshot};
}

