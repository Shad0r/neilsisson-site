export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.neilsisson.com') {
    url.hostname = 'neilsisson.com';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
