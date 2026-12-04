import type { Department } from '@/types/models';

function firstNumber(value: string) {
  const match = value.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  return match ? Number(match[1]) : null;
}

function direction(oldValue: string, newValue: string, dated: boolean) {
  if (dated) {
    const oldTime = Date.parse(oldValue);
    const newTime = Date.parse(newValue);
    if (!Number.isNaN(oldTime) && !Number.isNaN(newTime) && oldTime !== newTime) {
      return newTime > oldTime ? 'later' : 'earlier';
    }
    return 'different';
  }
  const oldNumber = firstNumber(oldValue);
  const newNumber = firstNumber(newValue);
  if (oldNumber !== null && newNumber !== null && oldNumber !== newNumber) {
    return newNumber > oldNumber ? 'larger' : 'smaller';
  }
  return 'different';
}

function describe(fieldName: string, oldValue: string, newValue: string, department: Department) {
  const field = fieldName.trim();
  const previous = oldValue.trim();
  const next = newValue.trim();
  const haystack = `${field} ${previous} ${next}`.toLowerCase();
  const name = field.toLowerCase();
  const dated = /opening|date|handover|gallery/.test(haystack);
  const change = direction(previous, next, dated);
  const marketing = department === 'MARKETING';

  if (dated && change === 'later') {
    return marketing
      ? `Moving the ${name} from ${previous} to ${next} may give the campaign more time to refresh brochures and images, and may delay the first public visits.`
      : `Moving the ${name} from ${previous} to ${next} may delay buyer visits, and may give the sales team more time to brief on the new date.`;
  }
  if (dated && change === 'earlier') {
    return marketing
      ? `Bringing the ${name} forward from ${previous} to ${next} may increase early public interest, and may leave less time to finish campaign creative.`
      : `Bringing the ${name} forward from ${previous} to ${next} may bring buyer visits forward, so the sales story needs to be ready sooner.`;
  }
  if (/area|sqm|clubhouse|amenity/.test(haystack) && change === 'larger') {
    return marketing
      ? `Increasing the ${name} from ${previous} to ${next} may strengthen the amenity story and may increase interest from people comparing shared facilities.`
      : `Increasing the ${name} from ${previous} to ${next} may give the sales team a stronger amenity to talk through on a visit.`;
  }
  if (/area|sqm|clubhouse|amenity/.test(haystack) && change === 'smaller') {
    return marketing
      ? `Reducing the ${name} from ${previous} to ${next} may weaken the amenity story in brochures and on the website.`
      : `Reducing the ${name} from ${previous} to ${next} may reduce how strongly the sales team can feature that amenity.`;
  }
  if (/facade|finish|material|colour|color/.test(haystack)) {
    return marketing
      ? `Changing the ${name} from ${previous} to ${next} may change how the development looks in photography, so new images may draw more attention once the old renders are replaced.`
      : `Changing the ${name} from ${previous} to ${next} may change what the sales team can show a buyer. Old images should leave the conversation.`;
  }
  if (/price|cost/.test(haystack) && change === 'larger') {
    return `Raising the ${name} from ${previous} to ${next} may reduce price-led enquiries and may shift interest toward buyers comparing specification.`;
  }
  if (/price|cost/.test(haystack) && change === 'smaller') {
    return `Lowering the ${name} from ${previous} to ${next} may increase enquiries from buyers who compare on price.`;
  }
  if (/bhk|apartment|configuration|unit|mix/.test(haystack)) {
    return `Changing the ${name} from ${previous} to ${next} may change which buyer groups can be spoken to.`;
  }
  return marketing
    ? `Changing the ${name} from ${previous} to ${next} may change what can be promised in brochures, on the website, and in campaign images.`
    : `Changing the ${name} from ${previous} to ${next} may change what can be promised in a buyer conversation.`;
}

function modelSentenceIsSafe(effect: string, newValue: string) {
  const text = effect.trim();
  if (!text || /%|\bpercent/i.test(text)) return false;
  return text.toLowerCase().includes(newValue.trim().toLowerCase());
}

export function outlookFor(
  change: { fieldName: string; oldValue: string; newValue: string; likelyEffect?: string },
  department: Department,
) {
  const stored = change.likelyEffect?.trim() ?? '';
  if (modelSentenceIsSafe(stored, change.newValue)) return stored;
  return describe(change.fieldName, change.oldValue, change.newValue, department);
}
