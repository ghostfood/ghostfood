(function () {
  const background = document.getElementById('ultramix-card-background');
  const year = (90 + Math.floor(Math.random() * 20)) % 100;
  const imageClass = 'bg-avatar-ultramix-' + String(year).padStart(2, '0');
  background.classList.replace('bg-avatar-ultramix-00', imageClass);
}());
