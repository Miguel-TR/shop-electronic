if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelector('.filtros')?.removeAttribute('open');
}
document.querySelector('.orden')?.addEventListener('change', (event) => event.target.form.requestSubmit());
