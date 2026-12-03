export const initialStage = 1;

export function bindStages(
    buttons: HTMLButtonElement[],
    panels: HTMLElement[],
    onSelect: (index: number) => void,
) {
    function choose(index: number) {
        buttons.forEach((button, n) => button.setAttribute('aria-pressed', String(n === index)));
        panels.forEach((panel, n) => { panel.hidden = n !== index; });
        onSelect(index);
    }
    buttons.forEach((button, index) => {
        button.addEventListener('click', () => choose(index));
        button.addEventListener('keydown', event => {
            const count = buttons.length;
            const movement: Record<string, number> = {
                ArrowLeft: (index + count - 1) % count,
                ArrowRight: (index + 1) % count,
                Home: 0,
                End: count - 1,
            };
            const target = movement[event.key];
            if (target === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
            event.preventDefault();
            buttons[target].focus();
            choose(target);
        });
    });
    choose(initialStage);
}
