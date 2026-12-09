export type Item = {name:string; kind:'weapon'|'shield'|'magic'|'heal'|'curse'|'steal'|'zap'|'hex'|'freeze'; power:number};
const w=(name:string,power:number):Item=>({name,kind:'weapon',power});
const s=(name:string,power:number):Item=>({name,kind:'shield',power});
const m=(name:string,power:number):Item=>({name,kind:'magic',power});
const h=(name:string,power:number):Item=>({name,kind:'heal',power});
const effect=(name:string,kind:Item['kind'],power=0):Item=>({name,kind,power});
const death=m('Death Ball',100), curse=effect('Cursed Treasure','curse');
const fairy=(n:number)=>h("Fairy's Gift",n), luona=(n:number)=>h('Luona',n);
export const TREASURE:Item[][]=[
 [m('Megira',200),luona(100),w('Great Sword',50),death,w('Staff',20),curse],
 [s('Big Shield',80),effect('Stripper','steal'),luona(200),s('Master Shield',100),fairy(100),w('Long Sword',40)],
 [fairy(200),death,effect('Zap','zap',100),fairy(100),s('Iron Shield',80),luona(100)],
 [death,w('Battle Axe',40),s("Hero's Shield",80),effect('Gogyal','hex',100),w('Spear',30),s('Great Shield',100)],
 [w('Saber',30),effect('Freeze','freeze',3),w('Master Sword',50),curse,luona(200),death],
 [m('Gidora',100),s('Trash Can Lid',50),fairy(200),w('Hammer',20),death,m('Ganda',200)]
];
export function describe(i:Item){switch(i.kind){case 'weapon':return i.power+' attack';case 'shield':return i.power+' defense';case 'magic':return i.power+' magic damage · ignores shields';case 'heal':return '+'+i.power+' life points';case 'curse':return 'Lose your best weapon and shield';case 'steal':return "Steal an opponent’s best weapon and shield";case 'zap':return 'All opponents lose 100 life points';case 'hex':return 'One opponent loses 100 life points';case 'freeze':return 'One opponent misses their next three turns';}}
