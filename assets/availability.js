// Snipe-IT's status label type is authoritative. Never infer readiness from
// an empty assignee alone. Recognize the existing app's known labels if type is absent.
(function (root) {
  'use strict';
  function canCheckout(asset) {
    if (!asset || !asset.id || asset.assigned_to) return false;
    const label = asset.status_label || {};
    const type = String(label.status_type || label.status_meta || label.meta || '').trim().toLowerCase();
    if (type) return type === 'deployable';
    return ['ready to deploy','พร้อมใช้งาน','พร้อมใช้'].includes(String(label.name || '').trim().toLowerCase());
  }
  root.AssetAvailability = {canCheckout};
})(typeof globalThis !== 'undefined' ? globalThis : window);
