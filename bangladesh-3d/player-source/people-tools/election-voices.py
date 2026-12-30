# Records the lines of the election (player/politics/lines.json) once.
import json,subprocess,sys,os,concurrent.futures as cf
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'..','voice');TMP=sys.argv[1]
WHO=dict(mota='VizHiwkPO7hXc967v4tE',karim='AyRPttdqoCVGu6Ae3lPx',mictal='50KSbSdmSbR3dtUvrfHJ',micana='OHhJ32z5ulznaiTfV1cI',micoff='zWUZkhydcumZrgSKghm5',m1='pQGRPxzOWSYYd5hldquE',m2='GuSivqtqi1qfWxEuGhqa',w1='50KSbSdmSbR3dtUvrfHJ',wf='VixjjTLMa0rgjbAS8LTX')
L=json.load(open(os.path.join(ROOT,'player/politics/lines.json')));dur={}
OLD=json.load(open(os.path.join(ROOT,'player/politics/said.json'))) if os.path.exists(os.path.join(ROOT,'player/politics/said.json')) else {}
def one(k):
 # What is recorded already with the same words stays.
 if k in OLD and OLD[k][:2]==L[k][:2] and os.path.exists(f'{OUT}/e-{k}.mp3'):return k,OLD[k][2]
 w,t,mood=L[k];raw=f'{TMP}/{k}.mp3'
 if not os.path.exists(raw):
  b=json.dumps({'text':f'[{mood}] {t}','model_id':'eleven_v3','voice_settings':{'stability':.5}})
  r=subprocess.run(['curl','-s','-f','-o',raw,'-H','xi-api-key: x','-H','content-type: application/json','-d',b,f'https://api.elevenlabs.io/v1/text-to-speech/{WHO[w]}?output_format=mp3_44100_128'],capture_output=True)
  if r.returncode:return k,None
 # Those over the loudspeaker sound as from a tin horn.
 f='silenceremove=start_periods=1:start_threshold=-45dB,'+('highpass=f=420,lowpass=f=3400,acompressor=threshold=-20dB:ratio=6,aecho=.8:.5:90|170:.22|.12,' if w.startswith('mic') else 'highpass=f=80,')+'loudnorm=I=-16:TP=-1.5'
 subprocess.run(['ffmpeg','-y','-v','error','-i',raw,'-af',f,'-ac','1','-ar','32000','-b:a','48k',f'{OUT}/e-{k}.mp3'],check=True)
 return k,float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{OUT}/e-{k}.mp3']))
with cf.ThreadPoolExecutor(3) as x:
 for k,d in x.map(one,L):dur[k]=d and round(d,2)
json.dump({k:[*L[k][:2],dur[k]] for k in L},open(os.path.join(ROOT,'player/politics/said.json'),'w'),ensure_ascii=False)
print(dur)
