(function () {
  const images = ['face-elvis.jpg', 'face-shadows.jpg', 'face-jones.jpg', 'face-diana.jpg', 'face-donna.jpg', 'face-adam.jpg', 'face-madonna.jpg', 'face-weddos.jpg', 'face-celine.jpg', 'face-rihanna.jpg', 'face-glee.jpg'];
  const backgrounds = document.querySelectorAll('#background5219, #uk-chart-hits-card-background');

  backgrounds.forEach(function (background) {
    const image = images[Math.floor(Math.random() * images.length)];
    const url = new URL('../img/music/faces/' + image, document.currentScript.src);
    if (background.id === 'background5219') {
      background.style.setProperty('--music-background-image', 'url("' + url.href + '")');
    } else {
      background.style.backgroundImage = 'url("' + url.href + '")';
    }
  });
}());
