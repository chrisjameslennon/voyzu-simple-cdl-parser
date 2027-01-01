import type { CsnNode } from '../csn/types.ts';
import { InvalidDefinitionError } from '../errors.ts';

/** Entity flags select output contracts; deny.write also controls effective field nullability. */
export function entityTransportFlags(node: CsnNode, owner: string) {
  const prefix = '@simplecdl.transport.';
  for (const [key, value] of Object.entries(node)) {
    if (!key.startsWith(prefix)) continue;
    const supported = key === prefix + 'deny.write' || key === prefix + 'deny.update';
    if (!supported || typeof value !== 'boolean') {
      throw new InvalidDefinitionError(`${owner}: entity transport annotations must be boolean deny.write or deny.update flags; found ${key}`);
    }
  }
  const write = node[prefix + 'deny.write'] === true;
  return {denyCreate: write, denyUpdate: write || node[prefix + 'deny.update'] === true};
}

export function transportFlags(node: CsnNode, owner: string) {
  const flag = (name: string) => {
    const key = '@simplecdl.transport.' + name;
    if (node[key] !== undefined && typeof node[key] !== 'boolean') invalid(`${key} must be a boolean`);
    return node[key] === true;
  };
  function invalid(message: string): never {
    throw new InvalidDefinitionError(`${owner}: ${message}`);
  }
  const create = flag('deny.create'), update = flag('deny.update'), both = flag('deny.createAndUpdate');
  const write = flag('deny.write'), denyDelete = flag('deny.delete');
  const onCreate = flag('mandatory.onCreate'), onUpdate = flag('mandatory.onUpdate'), onBoth = flag('mandatory.onCreateAndUpdate');
  if (create && update) invalid('Use deny.createAndUpdate instead of deny.create plus deny.update');
  if (onCreate && onUpdate) invalid('Use mandatory.onCreateAndUpdate instead of mandatory.onCreate plus mandatory.onUpdate');
  if ((onCreate || onBoth) && (create || both || write)) invalid('A create field cannot be both mandatory and denied');
  if ((onUpdate || onBoth) && (update || both || write)) invalid('An update field cannot be both mandatory and denied');
  const computed = node.value !== undefined || node.$calc === true || node['@Core.Computed'] === true;
  // CDL keys establish identity: supply it on create, then never change or clear it.
  // Persistence identity annotations do not weaken the transport contract.
  const key = node.key === true;
  if (key && (create || both || write || computed)) invalid('A key must be available and mandatory in a create contract');
  if (key && (onUpdate || onBoth)) invalid('A key cannot be mandatory in an update contract');
  if (computed && (onCreate || onUpdate || onBoth)) invalid('Computed fields cannot be mandatory in a write contract');
  return {denyCreate: create || both || write || computed, denyUpdate: key || update || both || write || computed,
    mandatoryCreate: key || onCreate || onBoth, mandatoryUpdate: onUpdate || onBoth,
    nullable: !(key || denyDelete || write), computed, immutable: key};
}
