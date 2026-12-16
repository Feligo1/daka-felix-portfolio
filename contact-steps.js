(() => {
    const form = document.getElementById('contactForm');
    const send = form.querySelector('[type="submit"]');
    const steps = [['name', 'email'], ['subject', 'service'], ['message']];
    const fields = steps.map(ids => ids.map(id => form.elements.namedItem(id)));
    const status = document.createElement('p');
    const actions = document.createElement('div');
    const back = document.createElement('button');
    const next = document.createElement('button');
    let current = 0;

    status.className = 'step-status';
    status.setAttribute('aria-live', 'polite');
    actions.className = 'step-actions';
    next.type = back.type = 'button';
    next.textContent = 'Continue →';
    back.textContent = 'Back';
    form.prepend(status);
    form.append(actions);
    actions.append(back, next, send);

    function showStep(index, focus = true) {
        current = index;
        status.textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
        fields.forEach((group, i) => {
            for (const field of group) field.closest('.form-group').hidden = i !== index;
        });
        back.hidden = index === 0;
        send.hidden = index !== steps.length - 1;
        next.hidden = !send.hidden;
        if (focus) fields[index][0].focus();
    }

    function validate(group) {
        for (const field of group) {
            field.setCustomValidity('');
            if (!field.value.trim()) field.setCustomValidity('Please complete this field.');
            else if (field.type === 'email' && !isValidEmail(field.value.trim())) {
                field.setCustomValidity('Please enter a valid email address.');
            }
            if (!field.validity.valid) {
                if (group !== fields[current]) showStep(fields.indexOf(group));
                field.reportValidity();
                return false;
            }
        }
        return true;
    }

    function advance() {
        if (current < fields.length - 1 && validate(fields[current])) showStep(current + 1);
    }

    form.addEventListener('input', event => event.target.setCustomValidity(''));
    back.addEventListener('click', () => {
        if (!send.disabled && current > 0) showStep(current - 1);
    });
    next.addEventListener('click', advance);
    form.addEventListener('submit', event => {
        const early = send.hidden;
        if (send.disabled || early || !fields.every(validate)) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (early && !send.disabled) advance();
        }
    }, true);
    form.addEventListener('reset', () => {
        fields.flat().forEach(field => field.setCustomValidity(''));
        showStep(0, false);
    });
    form.noValidate = true;
    showStep(0, false);
})();
