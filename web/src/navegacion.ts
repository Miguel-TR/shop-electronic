export function irALogin() {
    const { pathname, search } = window.location;
    window.location.assign(`/login?volver=${encodeURIComponent(pathname + search)}`);
}
