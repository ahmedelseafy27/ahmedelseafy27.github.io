/* Films are served in pieces when the browser asks for pieces: Safari on iPhone will not play them otherwise. */
export default {
  async fetch(request, env, ctx) {
    const r = await env.ASSETS.fetch(request);
    const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
    const h = new Headers(r.headers);
    h.set('accept-ranges', 'bytes');
    if (r.status !== 200 || !r.body || !m || (!m[1] && !m[2])) return new Response(r.body, { status: r.status, headers: h });
    /* the asset store does not always say how long a film is; then the film is read first (25 MB at most) */
    let size = +r.headers.get('content-length'), whole = null;
    if (!size) { whole = await r.arrayBuffer(); size = whole.byteLength; }
    const start = m[1] ? +m[1] : Math.max(0, size - +m[2]);
    const end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start > end) {
      if (!whole) await r.body.cancel();
      return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    }
    h.set('content-range', `bytes ${start}-${end}/${size}`);
    h.set('content-length', String(end - start + 1));
    if (whole) return new Response(new Uint8Array(whole, start, end - start + 1), { status: 206, headers: h });
    if ((!start && end === size - 1)) return new Response(r.body, { status: 206, headers: h });
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    ctx.waitUntil(cut(r.body, writable, start, end).catch(() => {}));
    return new Response(readable, { status: 206, headers: h });
  },
};
async function cut(body, writable, start, end) {
  const reader = body.getReader(), writer = writable.getWriter();
  let at = 0;
  try {
    while (at <= end) {
      const { done, value } = await reader.read();
      if (done) break;
      const from = Math.max(0, start - at), to = Math.min(value.length, end + 1 - at);
      if (to > from) await writer.write(value.subarray(from, to));
      at += value.length;
    }
    await writer.close();
  } finally {
    reader.cancel().catch(() => {});
  }
}
