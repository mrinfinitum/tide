// What a visitor sees when the database can't be read. The provider's own error text (quota notices, connection
// strings, SQL) stays in the server log and never reaches the page: it means nothing to a reader and can leak
// details of the setup.

/** A plain "temporarily down" line for a page, with the real error logged on the server. */
export function temporarilyDown(what:string,error:unknown):string{
  console.error(`[data] ${what} could not be loaded:`,error instanceof Error?error.message:error);
  return `${what} is temporarily down. Please check back soon.`;
}
