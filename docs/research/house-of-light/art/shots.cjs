const W1=[0,2,4,6,8,0,2,4,6,8,0],W2=[1,3,5,7,9,1,3,5,7,9,1],all=v=>Array(11).fill(v),past=v=>all(0).map((_,k)=>k<7?0:v)
const base={size:[1920,1080],fov:1.0,fog:.014,wl:W1,wr:W2,litL:all(1),litR:all(1)}
const D=-56.01
const S=module.exports={
 nave:{...base,eye:[0,1.5,8.5],look:[0,1.5,-40],shift:.23,fov:.94},
 doors:{...base,eye:[0,1.7,D+22],look:[0,1.7,-90],shift:.30,fov:1.0,doorZ:D,doorA:.035,litL:all(0),litR:all(0),ring:.3},
 opening:{...base,eye:[0,1.7,D+20],look:[0,1.7,-90],shift:.30,fov:1.0,doorZ:D,doorA:2.7,rose:3.2,fog:.026,ring:.4,litL:past(1),litR:past(1)},
 title:{...base,eye:[0,1.5,-44],look:[0,1.5,-97],shift:.27,fov:.86,litL:all(0),litR:all(0),fog:.013,rose:1.35,lineI:.4,ry:15.2,titleZ:-58.6,titleH:2.08},
 window:{...base,eye:[-5.2,1.6,-15.2],look:[7,1.6,-20.6],shift:.27,fov:1.02,fog:.02,beamR:1.7,beam:.5,ring:.5},
 drop:{...base,eye:[0,12.2,-84.5],look:[0,12.2,-97],fov:1.30,litL:all(0),litR:all(0),fog:.022,rose:1.15,lineI:.3,eyeI:1.3},
}
const ph={size:[1170,2532]}
S.pdoors={...S.doors,...ph,eye:[0,1.7,D+29],shift:.16,fov:1.0}
S.pnave={...S.nave,...ph,eye:[5.4,1.5,-3],look:[5.4-28.67,1.5,-103],shift:.17,fov:1.02}
S.ptitle={...S.title,...ph,eye:[0,1.5,-36],shift:.18,fov:.95,titleZ:-60,titleH:1.75}
