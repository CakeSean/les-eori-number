import '@shopify/ui-extensions/preact';
import { render } from 'preact';
import { signal, computed, effect } from '@preact/signals';

// Export the extension
export default async () => {
  render(<Extension />, document.body);
};

function Extension() {
  // Ensure attributes can be updated in this checkout context
  if (!shopify.instructions.value.attributes.canUpdateAttributes) {
    return (
      <s-banner heading="EORI" tone="warning">
        {shopify.i18n.translate('attributeChangesAreNotSupported')}
      </s-banner>
    );
  }

  // EU country codes (ISO 3166-1 alpha-2)
  const EU_COUNTRIES = new Set([
    'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'
  ]);

  // Signals for EORI and validation
  const eori = signal('');
  const error = signal('');

  // Derive whether the current shipping address is in the EU
  const isEU = computed(() => {
    // Access to shippingAddress requires "Protected Customer Data" approval in the Partner Dashboard.
    // Ensure the app has the necessary permissions and the user has entered an address.
    const country = shopify?.shippingAddress?.value?.countryCode;
    // return true;
    return country ? EU_COUNTRIES.has(country) : false;
  });

  // Keep the checkout attribute in sync when the value changes and is valid
  effect(() => {
    (async () => {
      // Only apply when EU address and value is non-empty & valid
      if (!isEU.value) {
        // Remove attribute if not EU destination
        await shopify.applyAttributeChange({ key: 'eori_number', type: 'removeAttribute' });
        eori.value = '';
        error.value = '';
        return;
      }
      if (eori.value && !isValidEori(eori.value)) {
        // Do not persist invalid value
        return;
      }
      if (eori.value) {
        await shopify.applyAttributeChange({ key: 'eori_number', type: 'updateAttribute', value: eori.value });
      }
    })();
  });

  function isValidEori(val) {
    // Simple generic EORI validation: two letters + 8–15 alphanumeric
    // (formats vary by country; customize if needed)
    const regex = /^[A-Z]{2}[A-Z0-9]{8,15}$/i;
    return regex.test(val.trim());
  }

  // UI
  return (
    <s-stack gap="base">
      {isEU.value ? (
        <s-stack gap="base">
          <s-text>{shopify.i18n.translate('eoriFieldTitle')}</s-text>
          <s-text-field
            id="eori-input"
            label={shopify.i18n.translate('eoriPlaceholder')}
            value={eori.value}
            onInput={(e) => {
              error.value = '';
              // @ts-ignore
              eori.value = e.currentTarget?.value || '';
            }}
            error={error.value || undefined}
          />
        </s-stack>
      ) : null}
    </s-stack>
  );
}
