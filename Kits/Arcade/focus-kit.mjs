import {defineDomainServiceKit} from 'nexusengine/domain-service-kit';
import {createArcadeFocusState} from './focus-state.mjs';
/** Candidate against inspected Core e26a7bc. Engine installation must be verified on a complete checkout. */
export function createArcadeFocusKit({cabinetIds,publish}={}){
  return defineDomainServiceKit({id:'arcade-focus-kit',domain:'arcade',domainPath:'n:arcade:focus',parentDomainPath:'n:arcade',apiName:'arcadeFocus',version:'0.1.0',stability:'candidate',provides:['n:arcade:focus'],snapshot:'required',reset:'required',createApi(){return createArcadeFocusState(cabinetIds,{publish});}});
}
