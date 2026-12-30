import {doorway} from './mansion.js'
import {wear} from '../../nature.js'
export async function politics({manor,ph,s}){wear(manor.bare);const doors=doorway(manor,ph,s);return {manor,update(dt){doors(dt,[],false)},film(){}}}
