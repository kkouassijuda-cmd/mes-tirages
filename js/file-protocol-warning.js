/**
 * Script classique (pas un module) : il s'exécute même quand la page est ouverte
 * par double-clic (file://), cas où le navigateur bloque les modules de l'application.
 * Il affiche alors un avertissement expliquant comment lancer l'application.
 */
(function () {
  if (location.protocol !== 'file:') return;

  var banner = document.createElement('div');
  banner.className = 'file-warning';
  banner.setAttribute('role', 'alert');
  banner.innerHTML =
    '<strong>L’application ne peut pas fonctionner ouverte comme un simple fichier.</strong>' +
    '<span>Dans le terminal, dans le dossier du projet, tape <code>npm start</code>, ' +
    'puis ouvre <a href="http://localhost:3000">http://localhost:3000</a>.</span>';

  document.addEventListener('DOMContentLoaded', function () {
    document.body.prepend(banner);
  });
})();
