import { gatheringSkills, type GatherSkill } from './gathering-engine';
export type Page='Overview'|'Next steps'|'Characters'|'Gear guide'|'Stamps'|'Statues'|'Cards'|'Alchemy'|'Construction'|'3D Printer'|'Toolbox import'|'Craft Planning'|'Upgrade Vault'|'Resource Fund'|'Armour Smithy'|'Pet Collection'|'Ore Munchers'|'Storage'|'Workspace'|'Death Note'|'Tome'|GatherSkill;
export const navigation:{name:Page;icon:string}[]=[
 {name:'Overview',icon:'home'},{name:'Next steps',icon:'flag'},{name:'Characters',icon:'users'},
 {name:'Gear guide',icon:'box'},
 {name:'Stamps',icon:'stamp'},{name:'Statues',icon:'statue'},{name:'Cards',icon:'cards'},
 {name:'Craft Planning',icon:'box'},{name:'Alchemy',icon:'flask'},{name:'Construction',icon:'layers'},
 {name:'3D Printer',icon:'box'},{name:'Upgrade Vault',icon:'chart'},{name:'Resource Fund',icon:'layers'},
 {name:'Storage',icon:'box'},
 {name:'Armour Smithy',icon:'statue'},{name:'Pet Collection',icon:'users'},{name:'Ore Munchers',icon:'mountain'},
 {name:'Toolbox import',icon:'upload'},{name:'Workspace',icon:'layers'},
 {name:'Death Note',icon:'statue'},{name:'Tome',icon:'book'},
 ...gatheringSkills.map(name=>({name,icon:'mountain'}))
];
export const navigationGroups:{label:string;pages:Page[]}[]=[
 {label:'General',pages:['Overview','Next steps','Characters','Gear guide','Cards','Stamps','Storage','Craft Planning','Pet Collection','Upgrade Vault']},
 {label:'Gathering skills',pages:[...gatheringSkills]},
 {label:'World 1',pages:['Statues','Resource Fund','Ore Munchers']},
 {label:'World 2',pages:['Alchemy']},
 {label:'World 3',pages:['Death Note','Construction','3D Printer','Armour Smithy']},
 {label:'World 4',pages:['Tome']},
 {label:'Data & settings',pages:['Toolbox import','Workspace']}
];
