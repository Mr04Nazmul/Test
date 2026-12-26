// The sellers at the school gate, as at every school in the country: where they
// stand, what they sell, and where their customers stand. Metres from the front
// of the old building like in plan.js, +z towards the road.
// goods: [name, price, what he then does (activities.js), effect]
export const SELLERS=[
 {id:'jhal',x:4.3,z:74.2,look:'05',clip:'mix',shade:.08,at:[[-.75,1.5],[.05,1.62],[.8,1.45]],say:'ঝাল বেশি দিমু মামা?',goods:[['ঝালমুড়ি খান',10,'eat']]},
 {id:'fuchka',x:8.4,z:73.7,look:'03',clip:'serve',shade:.55,at:[[-.95,1.95],[-.2,2.05],[.6,2.0],[1.35,1.9]],say:'এক প্লেট ফুচকা, টক বেশি!',goods:[['ফুচকা খান',30,'eat'],['চটপটি খান',40,'eat']]},
 {id:'ice',x:12.7,z:74.3,look:'06',clip:'idle',shade:.3,at:[[-.6,1.5],[.2,1.6]],say:'এই আইসক্রিম! ঠান্ডা আইসক্রিম!',goods:[['কুলফি খান',20,'eat']]},
 {id:'achar',x:20.2,z:74,look:'05',clip:'serve',shade:.8,at:[[-.8,1.6],[0,1.7],[.85,1.6]],say:'বরইয়ের আচার, তেঁতুলের আচার, আমড়া মাখা!',goods:[['আমড়া মাখা খান',10,'eat'],['বরইয়ের আচার খান',10,'eat']]},
 {id:'books',x:25.2,z:70.9,look:'04',clip:'lean',shade:.15,at:[[-.9,1.9],[0,2.0],[.9,1.9]],say:'খাতা কলম লাগবে?',goods:[['চিপস খান',10,'eat']]},
 {id:'cane',x:-5.9,z:74,look:'05',clip:'crank',shade:.42,at:[[.5,1.75],[1.25,1.7]],say:'আখের রস, একদম ঠান্ডা!',goods:[['আখের রস খান',15,'water']]},
 {id:'badam',x:-8.9,z:74.4,look:'02',clip:'ground',shade:.66,at:[[-.4,1.35],[.45,1.4]],say:'এই বাদাম, গরম বাদাম!',goods:[['বাদাম খান',10,'eat']]},
 {id:'mithai',x:-15.2,z:74.8,look:'05',clip:'pole',shade:.95,at:[[-.35,1.25],[.5,1.3]],say:'হাওয়াই মিঠাই! মিষ্টি মিষ্টি!',goods:[['হাওয়াই মিঠাই খান',10,'eat']]},
 {id:'tea',x:-17.2,z:70.6,look:'06',clip:'serve',shade:.5,at:[[-.9,2.0],[1.0,2.1]],say:'চা দিমু ভাই?',goods:[['দুধ চা খান',10,'tea'],['বিস্কুট খান',5,'eat']]}
]
export const PLACES=SELLERS.flatMap(v=>v.at.map(([x,z])=>({v,x:v.x+x,z:v.z+z,face:Math.atan2(-x*.8,-z)})))
export const OPEN=[95,1290]
