const directory = document.querySelector<HTMLDetailsElement>(".article-toc-desktop");

if (directory) {
    const sidebar = directory.closest<HTMLElement>(".right-sidebar")!;
    const container = sidebar.parentElement!;
    const leftSidebar = container.querySelector<HTMLElement>(".left-sidebar")!;
    const divider = directory.querySelector<HTMLElement>(".article-toc-resizer")!;
    const navigation = directory.querySelector<HTMLElement>("#TableOfContents")!;
    const minimumWidth = 220;
    const direction = getComputedStyle(sidebar).direction === "rtl" ? -1 : 1;
    let preferredWidth: number | undefined;
    let drag: { pointerId: number; startX: number; startWidth: number; maxWidth: number } | undefined;

    function maximumWidth() {
        const layout = getComputedStyle(container);
        const padding = parseFloat(layout.paddingLeft) + parseFloat(layout.paddingRight);
        const gaps = 2 * parseFloat(layout.columnGap);
        const available = container.clientWidth - padding - gaps - leftSidebar.offsetWidth;
        return Math.max(minimumWidth, Math.floor(available - 420));
    }

    function updateWidth(maxWidth: number) {
        const width = preferredWidth === undefined
            ? sidebar.offsetWidth
            : Math.min(maxWidth, Math.max(minimumWidth, preferredWidth));

        if (preferredWidth !== undefined) {
            sidebar.style.setProperty("--article-toc-width", width + "px");
            sidebar.setAttribute("data-toc-resized", "");
        }

        divider.setAttribute("aria-valuemin", String(minimumWidth));
        divider.setAttribute("aria-valuemax", String(maxWidth));
        divider.setAttribute("aria-valuenow", String(width));
    }

    function endDrag() {
        if (!drag) return;

        const pointerId = drag.pointerId;
        drag = undefined;
        document.documentElement.classList.remove("article-toc-resizing");
        if (divider.hasPointerCapture(pointerId)) divider.releasePointerCapture(pointerId);
    }

    directory.addEventListener("toggle", () => {
        if (!directory.open) {
            endDrag();
            return;
        }

        updateWidth(maximumWidth());
        const activeLink = navigation.querySelector(".active-class > a");
        if (activeLink) {
            const linkBounds = activeLink.getBoundingClientRect();
            const navigationBounds = navigation.getBoundingClientRect();
            navigation.scrollTop += linkBounds.top - navigationBounds.top
                - (navigation.clientHeight - linkBounds.height) / 2;
        }
    });

    divider.hidden = false;
    divider.addEventListener("pointerdown", (event) => {
        if (drag || event.button !== 0) return;

        drag = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startWidth: sidebar.offsetWidth,
            maxWidth: maximumWidth()
        };
        divider.setPointerCapture(event.pointerId);
        divider.focus({ preventScroll: true });
        document.documentElement.classList.add("article-toc-resizing");
        event.preventDefault();
    });

    divider.addEventListener("pointermove", (event) => {
        if (drag?.pointerId !== event.pointerId) return;

        const width = drag.startWidth + direction * (drag.startX - event.clientX);
        preferredWidth = Math.min(drag.maxWidth, Math.max(minimumWidth, width));
        updateWidth(drag.maxWidth);
    });

    divider.addEventListener("lostpointercapture", endDrag);

    divider.addEventListener("keydown", (event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

        const step = event.key === "ArrowLeft" ? 16 : -16;
        preferredWidth = sidebar.offsetWidth + direction * step;
        updateWidth(maximumWidth());
        event.preventDefault();
    });

    window.addEventListener("resize", () => {
        endDrag();
        if (directory.open && sidebar.offsetWidth > 0) updateWidth(maximumWidth());
    });
}
