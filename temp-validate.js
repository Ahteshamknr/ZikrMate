
function submitForm(e) {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const reason = document.getElementById('reason').value;
  const notes = document.getElementById('notes').value;

  // Build mailto link — opens user's email client with pre-filled request
  const subject = encodeURIComponent('Data Deletion Request — ZikrMate');
  const body = encodeURIComponent(
    'Hello,\n\nI would like to request deletion of my ZikrMate data.\n\n' +
    'Google Account Email: ' + email + '\n' +
    'Reason: ' + (reason || 'Not specified') + '\n' +
    'Notes: ' + (notes || 'None') + '\n\n' +
    'Please confirm once my data has been deleted.\n\nThank you.'
  );

  window.location.href = 'mailto:zikrmate@gmail.com?subject=' + subject + '&body=' + body;

  document.getElementById('deleteForm').style.display = 'none';
  document.getElementById('successMsg').style.display = 'block';
}
