// script.js – handles form validation, UI states, and Supabase API integration

// Publishable Supabase key (public – safe to expose in client code)
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_b90O2oQenZ04Cc0bDldw5A_49W2Bmln";

// Supabase REST endpoint for inserting leads
const SUPABASE_LEADS_ENDPOINT = "https://gfiallpqpmcdehxntlzc.supabase.co/rest/v1/leads";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('leadForm');
  const submitBtn = document.getElementById('submitBtn');
  const statusEl = document.getElementById('formStatus');

  // Helper to show/hide error messages
  const setError = (input, message) => {
    const errorEl = input.parentElement.querySelector('.error-msg');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.style.visibility = message ? 'visible' : 'hidden';
    }
    input.classList.toggle('invalid', !!message);
  };

  // Validation rules matching the Supabase constraints
  const validators = {
    fullName: val => val.trim() ? '' : 'Full name is required.',
    mobileNumber: val => {
      const pattern = /^[6-9]\d{9}$/;
      return pattern.test(val) ? '' : 'Enter a valid 10‑digit Indian mobile number.';
    },
    age: val => {
      const ageNum = Number(val);
      return ageNum >= 18 && ageNum <= 100 ? '' : 'Age must be between 18 and 100.';
    },
    email: val => {
      if (!val) return '';
      const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
      return emailPattern.test(val) ? '' : 'Enter a valid email address.';
    },
    interests: () => {
      const checked = form.querySelectorAll('input[name="interests"]:checked');
      return checked.length ? '' : 'Select at least one interest.';
    },
    consent: () => {
      const consent = form.querySelector('#consent');
      return consent.checked ? '' : 'You must agree before submitting.';
    }
  };

  // Inline validation on blur
  Object.keys(validators).forEach(name => {
    const el = form.elements[name];
    if (el) {
      el.addEventListener('blur', () => validators[name](el.value) && setError(el, validators[name](el.value)));
    }
  });

  // Form submit handler
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Run all validators
    let allValid = true;
    for (const name of Object.keys(validators)) {
      const input = form.elements[name];
      if (input) {
        const message = validators[name](input.value);
        setError(input, message);
        if (message) allValid = false;
      } else if (name === 'interests' || name === 'consent') {
        // Handled specially inside validator
        const message = validators[name]();
        if (message) allValid = false;
      }
    }

    if (!allValid) {
      statusEl.textContent = 'Please fix the errors above.';
      statusEl.className = 'status-message error';
      return;
    }

    // Disable button to prevent duplicate submissions
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    statusEl.textContent = '';

    // Build payload matching Supabase column names
    const payload = {
      full_name: form.fullName.value.trim(),
      mobile_number: form.mobileNumber.value.trim(),
      age: Number(form.age.value),
      interests: Array.from(form.querySelectorAll('input[name="interests"]:checked')).map(cb => cb.value),
      consent: true,
      // Optional fields – include only if non‑empty
      ...(form.email.value.trim() && { email: form.email.value.trim() }),
      ...(form.city.value.trim() && { city: form.city.value.trim() }),
      ...(form.monthlyBudget.value && { monthly_budget: form.monthlyBudget.value }),
      preferred_contact_method: form.contactMethod.value,
      preferred_contact_time: form.contactTime.value
    };

    try {
      const response = await fetch(SUPABASE_LEADS_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': SUPABASE_PUBLISHABLE_KEY,
          'Authorization': `Bearer ${SUPABASE_PUBLISHABLE_KEY}`
        },
        body: JSON.stringify(payload)
      });

      if (response.status === 201) {
        // Success – Supabase returns an empty body for inserts
        statusEl.textContent = 'Thank You! Your request has been submitted successfully. Our team will contact you soon.';
        statusEl.className = 'status-message success';
        form.reset();
      } else {
        // Try to extract Supabase's JSON error
        let errorInfo = '';
        try {
          const errJson = await response.json();
          errorInfo = errJson.message || errJson.error || JSON.stringify(errJson);
        } catch (_) { /* ignore parsing errors */ }
        statusEl.textContent = `We couldn't submit your request right now. ${errorInfo ? '(' + errorInfo + ')' : ''}`;
        statusEl.className = 'status-message error';
      }
    } catch (networkErr) {
      console.error('Network error:', networkErr);
      statusEl.textContent = "We couldn't submit your request right now. Please try again in a moment.";
      statusEl.className = 'status-message error';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Get Free Consultation';
    }
  });
});
