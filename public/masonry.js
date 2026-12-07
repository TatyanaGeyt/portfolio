'use strict';

(() => {
    const grid = document.getElementById('photo-grid');

    if (!grid || document.body.classList.contains('client-page')) {
        return;
    }

    const css = document.createElement('style');

    css.textContent = `
        body:not(.client-page) #photo-grid.masonry-ready {
            position: relative;
            display: block;
            columns: auto;
            gap: 0;
        }

        body:not(.client-page) #photo-grid.masonry-ready > .photo {
            position: absolute;
            display: block;
            margin: 0;
            padding: 0;
            aspect-ratio: auto;
            overflow: hidden;
        }

        body:not(.client-page) #photo-grid.masonry-ready > .photo > img {
            display: block;
            width: 100%;
            height: 100%;
            max-width: 100%;
            object-fit: contain;
        }
    `;

    document.head.append(css);

    let frame = 0;
    let previousWidth = -1;

    function layout() {
        frame = 0;

        const width = grid.clientWidth;

        if (!width) return;

        previousWidth = width;

        const columns =
            matchMedia('(max-width: 600px)').matches ? 1 :
            matchMedia('(max-width: 920px)').matches ? 2 : 3;

        const gap = Math.min(28, Math.max(12, innerWidth * 0.02));

        const columnWidth =
            (width - gap * (columns - 1)) / columns;

        const heights = Array(columns).fill(0);

        grid.classList.add('masonry-ready');

        for (const tile of grid.querySelectorAll(':scope > .photo')) {
            const img = tile.querySelector('img');

            if (!img) continue;

            const w = Number(img.getAttribute('width')) || img.naturalWidth;

            const h = Number(img.getAttribute('height')) || img.naturalHeight;

            const ratio = w > 0 && h > 0 ? h / w : 5 / 4;
            const height = columnWidth * ratio;

            const col = heights.indexOf(Math.min(...heights));

            tile.style.left = `${col * (columnWidth + gap)}px`;
            tile.style.top = `${heights[col]}px`;
            tile.style.width = `${columnWidth}px`;
            tile.style.height = `${height}px`;

            heights[col] += height + gap;
        }

        grid.style.height =
            `${Math.max(0, Math.max(...heights) - gap)}px`;
    }

    function schedule() {
        if (!frame) {
            frame = requestAnimationFrame(layout);
        }
    }

    grid.addEventListener('load', schedule, true);
    grid.addEventListener('error', schedule, true);

    new MutationObserver(schedule).observe(grid, {
        childList: true
    });

    window.addEventListener('resize', schedule);

    if ('ResizeObserver' in window) {
        new ResizeObserver(() => {
            if (grid.clientWidth !== previousWidth) {
                schedule();
            }
        }).observe(grid);
    }

    layout();
})();