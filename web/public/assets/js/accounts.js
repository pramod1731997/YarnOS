// Owner account list, device controls and activity history.

function people(data) {
  const rows=data.users.map(u=>line(u.login,[t(u.role),u.unit].filter(Boolean).join(' · '),
    u.role==='owner'?'':button(u.enabled?'disable':'enable',u.login))).join('');
  const options=data.factory ? unitOptions(data.factory,'') : data.units.map(code=>'<option>'+escapeText(code)+'</option>').join('');
  return `<div class="pair"><section><h2>${t('people')}</h2>${rows}</section>
    <section><h2>${t('add')}</h2>${options?`<form data-action="add">${credentials(true)}
    <label>${t('role')}<select name="role"><option value="helper">${t('helper')}</option>
    <option value="worker">${t('worker')}</option></select></label>
    <label>${t('unit')}<select name="unit">${options}</select></label>
    <button class="primary">${t('add')}</button><p>${t('instruction')}</p></form>`:t('empty')}</section></div>`;
}

function devicePage(data) {
  const rows = data.devices.map(device => {
    const action = device.state === 'approved' ? 'revoke' : 'approve';
    const control = device.id === data.me.device ? '' : button(action, device.id);
    return line(
      device.label + ' · ' + device.login,
      t(device.state) + ' · ' + device.id.slice(0, 8) + (device.lastSeen?' · '+new Date(device.lastSeen).toLocaleString(language+'-IN',{timeZone:'Asia/Kolkata'}):''),
      control
    );
  });
  return '<section><h2>' + t('devices') + '</h2>' + rows.join('') + '</section>';
}

function activityPage(data) {
  const rows = data.logs.map(log => {
    const time = new Date(log.at).toLocaleString(language + '-IN',{timeZone:'Asia/Kolkata'});
    const detail = [log.target, log.device, time].filter(Boolean).join(' · ');
    return line(log.actor + ' · ' + t(log.action), detail);
  });
  return '<section><h2>' + t('activity') + '</h2><p>'+t('latestAudit')+'</p>'+box('auditFilter','searchActivity','search','',true,'id="auditSearch"')+'<div id="auditRows">' + rows.join('') + '</div></section>';
}
