import type { CollectionProgress, Progress } from '../../schema';
export type TrackerProps={progress:Progress;update:(fn:(c:CollectionProgress)=>CollectionProgress)=>void};
export function PlanningHeading({title,description}:{title:string;description:string}){
 return <div className="pagehead"><div className="eyebrow">ACCOUNT TOOLS</div><h1>{title}</h1><p>{description}</p></div>;
}
