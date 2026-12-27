import {Service} from 'homebridge';
import ReadThroughCache from '../readThroughCache.js';
import {SleepmePlatformAccessory} from '../platformAccessory';
import {ClientResponse, DeviceStatus} from '../sleepme/client';

function createService(
  {platformAccessory, readThroughCache}: {
    platformAccessory: SleepmePlatformAccessory,
    readThroughCache: ReadThroughCache
  },
  displayNameSlug: string,
  subtype: string,
  getter: (statusResponse: ClientResponse<DeviceStatus> | null) => faultValue) {
  const {platform, accessory} = platformAccessory;
  const {Active, StatusFault} = platform.Characteristic;
  const service = platform.Service.Faucet;
  const serviceName = `${accessory.displayName} - ${displayNameSlug}`;
  const serviceInstance = accessory.getService(serviceName) ||
    accessory.addService(service, serviceName, subtype);

  serviceInstance.getCharacteristic(Active)
    .onGet(() =>
      readThroughCache.get()
        .then(r => {
          return r ? r.data.control.thermal_control_status === 'active' : null;
        }));

  serviceInstance.getCharacteristic(StatusFault)
    .onGet(() =>
      readThroughCache.get().then(getter));

  return serviceInstance;
}

const NO_FAULT = 0;
const FAULT = 1;
type faultValue = 0 | 1 | null;

function responseToFaultStatusForConnection(response: ClientResponse<DeviceStatus> | null): faultValue {
  if (response === null) {
    return null
  }
  return response.data.status.is_connected ? NO_FAULT : FAULT;
}

function responseToFaultStatusForWaterLevel(response: ClientResponse<DeviceStatus> | null): faultValue {
  if (response === null) {
    return null
  }
  return response.data.status.is_water_low ? FAULT : NO_FAULT
}

export function createFaucetEmptyService(platformAccessory: SleepmePlatformAccessory, readThroughCache: ReadThroughCache): Service {
  return createService({platformAccessory, readThroughCache}, 'Tank Low Water Alert', 'tank-level', responseToFaultStatusForWaterLevel);
}

export function createFaucetOnlineService(platformAccessory: SleepmePlatformAccessory, readThroughCache: ReadThroughCache): Service {
  return createService({
    platformAccessory,
    readThroughCache,
  }, 'Network Connection', 'connectivity', responseToFaultStatusForConnection);
}