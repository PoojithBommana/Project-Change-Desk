import type { Department } from '../constants';

const MARKETING_FIELDS = /facade|clubhouse|amenity|gallery|opening|lobby|landscape|brand|material|finish|imagery|brochure/i;
const SALES_FIELDS = /opening|date|price|cost|area|sqm|bhk|mix|gallery|handover|booking|unit|apartment/i;

export function relevantTo(department: Department, change: { fieldName: string; affectedDepartments?: string[] }) {
  if (change.affectedDepartments?.includes(department)) return true;
  const pattern = department === 'MARKETING' ? MARKETING_FIELDS : SALES_FIELDS;
  return pattern.test(change.fieldName);
}

export function departmentsFor(change: { fieldName: string; affectedDepartments: Department[] }) {
  const departments = new Set<Department>(change.affectedDepartments);
  if (relevantTo('MARKETING', change)) departments.add('MARKETING');
  if (relevantTo('SALES', change)) departments.add('SALES');
  return [...departments];
}

export function departmentQuery(department: Department) {
  const pattern = department === 'MARKETING' ? MARKETING_FIELDS : SALES_FIELDS;
  return { $or: [{ affectedDepartments: department }, { fieldName: pattern }] };
}
