import { z } from 'zod';
export const kindSchema = z.enum(['item','monster','npc','vendor','recipe','stamp','statue','card']);
export const entrySchema = z.object({
 id:z.string().min(1), name:z.string().min(1), kind:kindSchema, world:z.number().int().min(0).max(20),
 category:z.string(), description:z.string(), sourceUrl:z.string().url(),
 sources:z.array(z.object({label:z.string(), note:z.string(), ref:z.string().optional()})),
 locations:z.array(z.object({label:z.string(),world:z.number().int().min(1).max(20),ref:z.string().optional()})).optional(),
 uses:z.array(z.string()), icon:z.string().optional(),
 facts:z.object({bonus:z.string().optional(),requirements:z.string().optional(),dropChance:z.string().optional(),values:z.array(z.string()).optional()}).optional()
});
export const snapshotSchema = z.object({fetchedAt:z.string().datetime().nullable(), sourceUrl:z.string().url(), entries:z.array(entrySchema)});
export type Entry = z.infer<typeof entrySchema>;
export type Snapshot = z.infer<typeof snapshotSchema>;
// Older imports can contain sparse preset arrays. IndexedDB retains holes and
// JSON backups turn them into null, so discard empty preset slots on read.
const presentPresets=(value:unknown)=>Array.isArray(value)?Array.from(value).filter(v=>v!=null):value;
export const characterSchema = z.object({
 id:z.string(),name:z.string(),className:z.string(),world:z.number().int().min(1).max(20),map:z.string(),
 combat:z.number().int().min(0),skills:z.record(z.number().int().min(0)),preset:z.string(),notes:z.string(),
 statValues:z.record(z.number().finite().nonnegative()).optional(),
 inventory:z.array(z.object({raw:z.string().max(200),amount:z.number().finite().nonnegative(),slot:z.number().int().nonnegative()})).max(10000).optional(),
 inventoryCapacity:z.number().int().nonnegative().optional(),
 cardLoadouts:z.preprocess(presentPresets,z.array(z.object({name:z.string(),cardIds:z.preprocess(v=>Array.isArray(v)?Array.from(v,x=>x??''):v,z.array(z.string()).max(8))})).optional()),
 equipment:z.object({armor:z.array(z.string()).default([]),tools:z.array(z.string()).default([]),food:z.array(z.string()).default([]),foodQuantities:z.array(z.number().int().nonnegative()).optional()}).optional(),
 talentPresets:z.preprocess(presentPresets,z.array(z.object({name:z.string(),levels:z.record(z.number().int().nonnegative())})).optional())
});
const amountSchema=z.number().finite().nonnegative();
const levelMap=z.record(z.number().int().nonnegative());
export const oreMuncherProgressSchema=z.object({
 ranks:levelMap.default({}),experience:z.record(amountSchema).default({}),levels:levelMap.default({}),
 eventDiscount:amountSchema.default(0),externalExpMulti:amountSchema.default(1)
});
export type OreMuncherProgress=z.infer<typeof oreMuncherProgressSchema>;
export const emptyOreMunchers=()=>oreMuncherProgressSchema.parse({});
export const collectionProgressSchema=z.object({
 crafts:levelMap.default({}),vault:levelMap.default({}),vaultMax:levelMap.default({}),resourceFund:z.record(z.boolean()).default({}),
 armorSets:z.record(z.boolean()).default({}),armorPieces:z.record(z.boolean()).default({}),
 pets:levelMap.default({}),petTradable:levelMap.default({}),petUpgraded:z.record(z.boolean()).default({}),alchemyUpgrades:levelMap.default({}),
 vaultDiscount:z.number().finite().min(0).max(100).default(0),
 vaultDarts:z.number().finite().nonnegative().default(0),
 vaultCompanion:z.number().finite().min(0).max(100).default(0),
 oreMunchers:oreMuncherProgressSchema.default({})
});
export type CollectionProgress=z.infer<typeof collectionProgressSchema>;
export const emptyCollections=():CollectionProgress=>collectionProgressSchema.parse({});
export const printerCellSchema=z.object({item:z.string(),rate:amountSchema});
export const printerGridSchema=z.object({
 extraColumns:z.number().int().min(0).max(5).default(0),
 rows:z.record(z.object({
  held:z.array(printerCellSchema).max(10).default([]),
  printing:z.array(printerCellSchema).max(2).default([])
 }))
});
export type PrinterCell=z.infer<typeof printerCellSchema>;
export type PrinterGrid=z.infer<typeof printerGridSchema>;
export const systemsProgressSchema=z.object({
 bubbles:levelMap.default({}),vials:levelMap.default({}),buildings:levelMap.default({}),
 activeBuilding:z.string().default(''),constructionNotes:z.string().default(''),
 printerSlots:z.array(z.object({id:z.string(),characterId:z.string(),item:z.string(),rate:amountSchema,active:z.boolean()})).default([]),
 printerGrid:printerGridSchema.optional()
});
export type SystemsProgress=z.infer<typeof systemsProgressSchema>;
export const miniGameSchema=z.object({
 tracked:z.boolean(),currency:amountSchema,runTotal:amountSchema,rate:amountSchema,discount:amountSchema.max(99.99),
 secondaryCurrency:amountSchema,secondaryRate:amountSchema,resets:z.number().int().nonnegative(),mega:z.number().int().nonnegative(),
 visibleThrough:z.number().int().nonnegative().optional(),activityLog:z.record(z.string().datetime()).optional(),
 upgrades:z.record(z.object({level:z.number().int().nonnegative(),unlocked:z.boolean().optional(),nextCost:amountSchema.optional()}))
});
export const goalSchema=z.object({id:z.string(),kind:z.enum(['combat','skill','world','stamp','statue','card']),targetId:z.string(),skill:z.string().optional(),target:z.number().int().positive()});
export const plannerSchema=z.object({
 focus:z.enum(['Balanced','Progression','Permanent bonuses']),includeResets:z.boolean(),hidden:z.array(z.string()),games:z.record(miniGameSchema),goals:z.array(goalSchema).default([])
});
export const storageProgressSchema=z.object({
 items:z.array(z.object({raw:z.string().max(200),amount:amountSchema,slot:z.number().int().nonnegative()})).max(10000),
 capacity:z.number().int().nonnegative().optional(),
 chests:z.record(amountSchema).optional()
});
export type StorageProgress=z.infer<typeof storageProgressSchema>;
export const goldenFoodSchema=z.object({
 storage:z.record(amountSchema).default({}),
 inventories:z.record(z.record(amountSchema)).default({})
});
export type GoldenFoodProgress=z.infer<typeof goldenFoodSchema>;
export const worldTrackersSchema=z.object({
 deathKills:z.record(amountSchema).default({}),
 eclipseUnlocked:z.boolean().optional(),
 tomeQuantities:z.record(amountSchema).default({}),
 tomePages:z.object({second:z.boolean().optional(),third:z.boolean().optional()}).default({})
});
export type WorldTrackers=z.infer<typeof worldTrackersSchema>;
export const gatheringProgressSchema=z.object({
 efficiencies:z.record(z.record(amountSchema)).default({}),
 powers:z.record(z.record(amountSchema)).default({}),
 breakdowns:z.record(z.record(z.object({
  base:amountSchema.optional(),
  multipliers:z.array(z.object({id:z.string(),name:z.string().max(120),value:amountSchema.min(0.000001)})).max(100).default([])
 }))).default({}),
 cardLoadouts:z.record(z.number().int().nonnegative()).default({}),
 sources:z.record(z.record(z.array(z.object({id:z.string(),name:z.string().max(120),amount:amountSchema,unit:z.enum(['flat','percent','multiplier'])})).max(100))).default({}),
 activeBubbles:z.record(z.record(z.boolean())).default({})
});
export type GatheringProgress=z.infer<typeof gatheringProgressSchema>;
export const emptyGathering=()=>gatheringProgressSchema.parse({});
export const progressSchema = z.object({version:z.literal(1),characters:z.array(characterSchema),levels:z.record(z.number().int().min(0)),milestones:z.record(z.boolean()),checks:z.record(z.boolean()),tiers:z.record(z.enum(['Normal','Gold','Onyx','Zenith'])).default({}),accountLevel:z.number().int().min(0).default(0),notes:z.string(),planner:plannerSchema.optional(),systems:systemsProgressSchema.optional(),collections:collectionProgressSchema.optional(),storage:storageProgressSchema.optional(),goldenFood:goldenFoodSchema.optional(),worldTrackers:worldTrackersSchema.optional(),gathering:gatheringProgressSchema.optional()});
export type Character = z.infer<typeof characterSchema>;
export type Progress = z.infer<typeof progressSchema>;
export type MiniGame = z.infer<typeof miniGameSchema>;
export type Planner = z.infer<typeof plannerSchema>;
export type Goal = z.infer<typeof goalSchema>;
