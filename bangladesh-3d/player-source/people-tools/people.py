D=dict
def keep(turn=0,sat=1,lift=1,add=0):return D(c=(0,0,0),keep=1,turn=turn,sat=sat,lift=lift,add=add)
def chk(c,d,s=.05,**k):return D(c=c,d=d,kind='check',s=s,**k)
def plaid(c,d,e,s=.1):return D(c=c,d=d,e=e,kind='plaid',s=s)
def bands(c,d,e,s=.1):return D(c=c,d=d,e=e,kind='bands',s=s)
def stripe(c,d,s=.035,w=.12):return D(c=c,d=d,kind='stripe',s=s,w=w)
def prt(c,d,e,s=.06,**k):return D(c=c,d=d,e=e,kind='print',s=s,**k)
def pl(c,**k):return D(c=c,**k)
def mx(e=0,n=0,m=0):return {k:v for k,v in(('eyes',e),('nose',n),('mouth',m)) if v}
G=(.40,.39,.375);LIP=(.40,.21,.17)
PEOPLE=[
 D(id='rahim',head=1,body=1,tone=(.50,.335,.23),mix=mx(0,5,4),paint='m',lips=LIP,hat='gamcha',hatc=[(.50,.15,.12),(.74,.66,.55)],q=D(cheek=-.8,jaw=-.4,long=.3,nose=.3),top=pl((.78,.76,.68)),low=plaid((.13,.24,.36),(.33,.45,.55),(.70,.64,.45)),scarf=keep(15,1)),
 D(id='moriom',head=2,body=2,tone=(.70,.50,.38),q=D(eyes=.4,nose=-.4,mouth=-.3,chin=-.4),top=keep(-115,1,1.1),scarf=keep(45,2.6),low=pl((.62,.40,.14))),
 D(id='kader',head=3,body=3,tone=(.47,.31,.205),hat='tupi',hatc=[(.88,.88,.85)],q=D(nlen=.5,bridge=.5,wide=-.3),top=pl((.82,.80,.74),coat=(.075,.075,.085)),low=plaid((.40,.18,.16),(.62,.55,.48),(.18,.17,.22))),
 D(id='amina',head=4,body=4,tone=(.58,.40,.29),notip=1,hat='ghomta',hatc=[(.70,.45,.10),(.45,.07,.07)],q=D(wide=.5,cheek=.7,nose=.4),top=prt((.70,.45,.10),(.50,.10,.08),(.85,.7,.3),.075,hem=(.12,.25)),scarf=pl((.45,.07,.07))),
 D(id='nahid',head=5,body=5,tone=(.54,.365,.26),q=D(long=-.4,nose=.4,lips=.4),top=stripe((.62,.28,.12),(.82,.62,.38),.05,.16),low=pl((.23,.24,.20)),scarf=keep(200,.8)),
 D(id='kabir',head=6,body=6,tone=(.64,.455,.335),mix=mx(0,0,4),lips=LIP,glasses=1,q=D(wide=-.3,nose=-.3,smile=.8),top=pl((.86,.86,.84),coat=(.16,.20,.30)),low=pl((.30,.28,.25))),
 D(id='hujur',head=3,body=3,tone=(.62,.44,.32),dye=(.075,.062,.055),mix=mx(5,5),hat='tupi',hatc=[(.90,.90,.88)],q=D(long=-.8,wide=.6,nose=-.5,eyes=.5,nlen=-.6,cheek=.7),top=pl((.88,.88,.86),neck=(.62,.55,.35)),low=pl((.86,.86,.84))),
 D(id='babul',head=1,body=5,tone=(.47,.31,.215),mix=mx(6,0,6),q=D(wide=.7,jaw=.8,nose=.9,lips=.7,long=-.5,eyes=-.2,hair=.3),top=chk((.14,.30,.24),(.55,.58,.40),.07),low=pl((.30,.22,.15)),scarf=keep(60,1.2)),
 D(id='selim',head=5,body=1,tone=(.45,.295,.20),mix=mx(1,6),paint='bM',q=D(nose=.8,jaw=.6,wide=.4,ridge=.7,lips=.3,hair=-.4),top=pl((.55,.17,.13)),low=chk((.26,.36,.30),(.62,.64,.50),.075),scarf=keep(160,.7)),
 D(id='rubel',head=5,body=6,tone=(.62,.435,.32),mix=mx(1,0,4),lips=(.44,.24,.20),q=D(long=.7,jaw=-.8,nose=-.6,eyes=.4,bridge=.6,hair=.7,smile=.9),top=pl((.02,.30,.20),sleeve=(.66,.08,.09),band=(1.20,.035,(.66,.08,.09))),low=pl((.20,.27,.38))),
 D(id='rokeya',head=4,body=4,tone=(.50,.34,.24),grey=.85,notip=1,mix=mx(1,3),hat='ghomta',hatc=[(.78,.77,.74),(.13,.13,.15)],q=D(wide=-.7,cheek=-1,long=.6,nose=-.3,lips=-.7,chin=.6),old=.7,top=pl((.79,.78,.75),hem=(.12,.23),d=(.70,.68,.62),e=(.13,.13,.15)),scarf=pl((.52,.51,.50))),
 D(id='shefali',head=2,body=4,tone=(.58,.40,.29),mix=mx(4,5),hat='ghomta',hatc=[(.12,.33,.40),(.80,.62,.25)],q=D(wide=.6,nose=.6,lips=.8,eyes=-.3,cheek=.5,mouth=.4),top=chk((.12,.33,.40),(.20,.45,.50),.05,hem=(.12,.25)),scarf=pl((.62,.44,.13))),
 D(id='jobbar',head=6,body=6,tone=(.55,.38,.27),grey=.85,mix=mx(3,5),glasses=1,q=D(long=.7,wide=-.6,cheek=-.7,nose=.5,nlen=.6,jaw=-.4,ears=.7),top=pl((.56,.66,.74),coat=(.20,.16,.12)),low=pl((.40,.38,.35))),
 D(id='harun',head=3,body=3,tone=(.43,.28,.19),mix=mx(6,6),q=D(cheek=-.9,long=.7,jaw=-.6,ridge=.6,nose=.6,wide=-.6),top=stripe((.52,.56,.44),(.42,.47,.36),.028,.2),low=pl((.48,.44,.36))),
 D(id='liton',head=5,body=5,tone=(.48,.325,.225),mix=mx(6,6,4),paint='M',lips=LIP,q=D(wide=.8,jaw=.9,cheek=.8,long=-.6,nose=.7,eyes=-.4,hair=-.5),top=pl((.24,.34,.50)),low=pl((.36,.31,.22)),scarf=keep(30,1.2)),
 D(id='moyna',head=2,body=2,tone=(.60,.41,.30),mix=mx(0,4),q=D(long=.8,wide=-.6,nose=.3,nlen=.5,eyes=.2,jaw=-.5,lips=.5),top=keep(-60,1.2,1.25),low=pl((.20,.18,.34)),scarf=keep(-20,2.2)),
 D(id='nasima',head=4,body=4,tone=(.63,.445,.33),notip=1,mix=mx(0,5),q=D(long=-.6,nose=-.6,eyes=.6,cheek=.3,lips=.5,wide=-.2,brow=.5),top=prt((.60,.36,.46),(.80,.62,.68),(.40,.18,.28),.05,hem=(.12,.24)),scarf=pl((.80,.80,.78))),
 D(id='jamal',head=1,body=6,tone=(.43,.28,.19),mix=mx(5,6,2),lips=(.33,.17,.14),hat='gamcha',hatc=[(.18,.36,.24),(.80,.78,.60)],q=D(nose=1,lips=.8,eyes=.4,long=.4,chin=.6,mouth=.6,hair=.5),top=chk((.72,.70,.62),(.55,.24,.18),.055),low=pl((.17,.18,.21))),
 # the six who keep the shops
 D(id='shop1',head=6,body=6,tone=(.56,.39,.285),mix=mx(5,1,4),paint='m',lips=LIP,q=D(wide=.7,cheek=.9,nose=.8,lips=.5,long=-.4),top=prt((.46,.16,.17),(.78,.66,.45),(.2,.1,.1),.05),low=pl((.22,.22,.25))),
 D(id='shop2',head=1,body=1,tone=(.57,.39,.28),mix=mx(3,0,4),lips=LIP,q=D(nose=-.7,bridge=.8,long=.7,eyes=.4,jaw=-.6),top=chk((.66,.74,.78),(.30,.42,.55),.035),low=bands((.20,.32,.24),(.42,.50,.32),(.78,.70,.42),.11),scarf=keep(-120,.8)),
 D(id='shop3',head=5,body=5,tone=(.47,.32,.22),mix=mx(3,0,4),paint='b',lips=LIP,hat='tupi',hatc=[(.80,.78,.70)],q=D(wide=.5,cheek=.6,nose=.7,eyes=-.3,jaw=.5,hair=.3),top=pl((.44,.52,.40)),low=pl((.42,.38,.30)),scarf=keep(180,.9)),
 D(id='shop4',head=1,body=5,tone=(.57,.395,.285),grey=.8,mix=mx(3,1,4),paint='bM',beardc=G,lips=LIP,glasses=1,q=D(wide=.8,cheek=.9,nose=.6,long=-.5,eyes=.2,jaw=.4),top=prt((.50,.33,.22),(.78,.68,.48),(.3,.16,.1),.045),low=pl((.55,.52,.45)),scarf=pl((.78,.76,.70))),
 D(id='shop5',head=1,body=1,tone=(.47,.315,.215),grey=.5,mix=mx(6,3,6),q=D(jaw=-.6,long=.5,nose=.2,eyes=.5,cheek=-.6,nlen=-.5),top=stripe((.36,.40,.42),(.70,.70,.64),.045,.12),low=plaid((.50,.17,.15),(.25,.10,.14),(.80,.70,.50),.09),scarf=keep(90,.7)),
 D(id='shop6',head=5,body=1,tone=(.64,.455,.34),mix=mx(3,1,4),paint='s',lips=LIP,q=D(long=.3,nose=-.8,jaw=.4,gap=.6,eyes=.5,lips=.6,hair=.5),top=prt((.80,.78,.70),(.20,.38,.50),(.75,.35,.2),.07),low=bands((.17,.18,.30),(.36,.40,.55),(.75,.72,.6),.09),scarf=keep(-60,.6)),
]
