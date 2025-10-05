// small helper if you want to add fetch wrappers later
export async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, opts);
  return res.json();
}
