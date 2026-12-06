// Materialize the forecast at commit time. Stored in the same immutable history
// transaction as the input snapshot. The old history has no projection, so it
// is explicitly labelled RECONSTRUCTED rather than misrepresented as original.
import {graphImpact} from './resources.mjs';
import {forecastDelays} from './forecast.mjs';
import {calculatePerformance} from './economics.mjs';
import {AS_OF, DATA_CLASS} from './contract.mjs';
export const FORECAST_MODEL='WP04_GROUPED_DELAYS_V1';
export function freezeForecast(snapshot){
 const graph=graphImpact(snapshot,forecastDelays(snapshot));
 return {model:FORECAST_MODEL,asOf:AS_OF,commitments:graph.commitments,projects:snapshot.projects.map(({id})=>{
  const p=calculatePerformance(snapshot,id,AS_OF);
  return {projectId:id,pp:p.pp,ev:p.ev,ac:p.ac,cpi:p.cpi,eac:p.eac};
 })};
}
export function projectForecastVersion(history,projectId){
 const f=history.meta?.forecast??freezeForecast(history.snapshot);
 const {projectId:_,...performance}=f.projects.find(p=>p.projectId===projectId)??{};
 return {revision:history.revision,at:history.at,action:history.meta?.action??null,projectId,asOf:f.asOf,
  assumption:f.model,versionStatus:history.meta?.forecast?'ORIGINAL_FROZEN':'RECONSTRUCTED',
  commitments:f.commitments.filter(c=>c.projectId===projectId),performance,data_class:DATA_CLASS};
}
