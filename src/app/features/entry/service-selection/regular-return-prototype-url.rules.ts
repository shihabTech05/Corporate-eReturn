export const REGULAR_RETURN_PROTOTYPE_FILE = 'corporate-full-flow-prototype-rev08.html';

export function buildRegularReturnPrototypeUrl(baseUri: string): string {
  const prototypeUrl = new URL(REGULAR_RETURN_PROTOTYPE_FILE, baseUri);
  prototypeUrl.hash = '/regular';
  return prototypeUrl.toString();
}
