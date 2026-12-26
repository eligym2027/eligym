// מקטין תמונה מהטלפון כדי שלא תתפוס הרבה מקום
ELI.shrinkPhoto = function (file) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(file);
    var image = new Image();
    image.onload = function () {
      var scale = Math.min(1, 1000 / Math.max(image.width, image.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    image.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error('לא ניתן לפתוח את התמונה'));
    };
    image.src = url;
  });
};
