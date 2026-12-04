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

export function describeLikelyEffect(fieldName: string, oldValue: string, newValue: string) {
  const field = fieldName.trim();
  const previous = oldValue.trim();
  const next = newValue.trim();
  const haystack = `${field} ${previous} ${next}`.toLowerCase();
  const name = field.toLowerCase();
  const dated = /opening|date|handover|gallery/.test(haystack);
  const change = direction(previous, next, dated);

  if (dated && change === 'later') {
    return `Moving the ${name} from ${previous} to ${next} may give the campaign more time to refresh brochures and images, and may delay the first public visits.`;
  }
  if (dated && change === 'earlier') {
    return `Bringing the ${name} forward from ${previous} to ${next} may increase early public interest, and may leave less time to finish campaign creative.`;
  }
  if (/area|sqm|clubhouse|amenity/.test(haystack) && change === 'larger') {
    return `Increasing the ${name} from ${previous} to ${next} may strengthen the amenity story and may increase interest from people comparing shared facilities.`;
  }
  if (/area|sqm|clubhouse|amenity/.test(haystack) && change === 'smaller') {
    return `Reducing the ${name} from ${previous} to ${next} may weaken the amenity story in brochures and on the website.`;
  }
  if (/facade|finish|material|colour|color/.test(haystack)) {
    return `Changing the ${name} from ${previous} to ${next} may change how the development looks in photography, so new images may draw more attention once the old renders are replaced.`;
  }
  if (/price|cost/.test(haystack) && change === 'larger') {
    return `Raising the ${name} from ${previous} to ${next} may reduce price-led enquiries and may shift interest toward buyers comparing specification.`;
  }
  if (/price|cost/.test(haystack) && change === 'smaller') {
    return `Lowering the ${name} from ${previous} to ${next} may increase enquiries from buyers who compare on price.`;
  }
  if (/bhk|apartment|configuration|unit|mix/.test(haystack)) {
    return `Changing the ${name} from ${previous} to ${next} may change which buyer groups the campaign and the sales team can speak to.`;
  }
  return `Changing the ${name} from ${previous} to ${next} may change what can be promised in brochures, on the website, and in buyer conversations.`;
}

export function usableLikelyEffect(effect: string, newValue: string) {
  const text = effect.trim();
  if (!text || text.length > 500) return false;
  if (/%|\bpercent/i.test(text)) return false;
  return text.toLowerCase().includes(newValue.trim().toLowerCase());
}
