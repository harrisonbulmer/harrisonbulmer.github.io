export type Page='Overview'|'Next steps'|'Characters'|'Gear guide'|'Stamps'|'Statues'|'Cards'|'Alchemy'|'Construction'|'3D Printer'|'Toolbox import'|'Craft Planning'|'Upgrade Vault'|'Resource Fund'|'Armour Smithy'|'Pet Collection'|'Ore Munchers'|'Storage'|'Workspace';
export const navigation:{name:Page;icon:string}[]=[
 {name:'Overview',icon:'home'},{name:'Next steps',icon:'flag'},{name:'Characters',icon:'users'},
 {name:'Gear guide',icon:'box'},
 {name:'Stamps',icon:'stamp'},{name:'Statues',icon:'statue'},{name:'Cards',icon:'cards'},
 {name:'Craft Planning',icon:'box'},{name:'Alchemy',icon:'flask'},{name:'Construction',icon:'layers'},
 {name:'3D Printer',icon:'box'},{name:'Upgrade Vault',icon:'chart'},{name:'Resource Fund',icon:'layers'},
 {name:'Storage',icon:'box'},
 {name:'Armour Smithy',icon:'statue'},{name:'Pet Collection',icon:'users'},{name:'Ore Munchers',icon:'mountain'},
 {name:'Toolbox import',icon:'upload'},{name:'Workspace',icon:'layers'}
];
export const navigationGroups:{label:string;pages:Page[]}[]=[
 {label:'Character planning',pages:['Overview','Next steps','Characters','Gear guide']},
 {label:'Collections',pages:['Stamps','Statues','Cards','Pet Collection']},
 {label:'Account systems',pages:['Alchemy','Construction','3D Printer','Storage','Upgrade Vault','Resource Fund','Ore Munchers','Armour Smithy']},
 {label:'Crafting',pages:['Craft Planning']},
 {label:'Data & settings',pages:['Toolbox import','Workspace']}
];
