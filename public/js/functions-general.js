(() => {
    let animation;

    window.topFunction = function () {
        cancelAnimationFrame(animation);
        const start = window.scrollY;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            window.scrollTo({ top: 0, behavior: 'instant' });
            return;
        }
        const started = performance.now();
        function step(now) {
            const progress = Math.min((now - started) / 600, 1);
            const eased = 0.5 - Math.cos(progress * Math.PI) / 2;
            window.scrollTo({ top: start * (1 - eased), behavior: 'instant' });
            if (progress < 1) animation = requestAnimationFrame(step);
        }
        animation = requestAnimationFrame(step);
    };

    function setupBackToTop() {
        const top = document.getElementById('top');
        if (!top) return;
        top.removeAttribute('onclick');
        top.setAttribute('aria-label', 'Go to top of page');
        function updateVisibility() {
            const visible = window.scrollY > 200;
            top.hidden = !visible;
            top.style.display = visible ? 'block' : 'none';
        }
        top.addEventListener('click', (event) => {
            event.preventDefault();
            window.topFunction();
        });
        ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach((event) => {
            window.addEventListener(event, () => cancelAnimationFrame(animation), { passive: true });
        });
        window.addEventListener('scroll', updateVisibility, { passive: true });
        updateVisibility();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', setupBackToTop, { once: true });
    } else {
        setupBackToTop();
    }
})();