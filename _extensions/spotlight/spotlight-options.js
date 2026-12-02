// Reads the spotlight options from `revealjs-spotlight`, which Quarto hands to
// Reveal.js as `revealjsSpotlight`, and gives them to the upstream plugin,
// which reads `spotlight`. The upstream `spotlight.js` stays unchanged.
//
// The upstream script starts itself by adding a `ready` listener when it
// loads, so this script must load first. It wraps that one listener, so that
// it does nothing when `enabled` is off, and leaves every other listener alone.
(function () {
  var UPSTREAM_LISTENER = "onRevealJsReady";

  // The schema coerces the string "false" (any case) to false, so read the
  // switch the same way and treat every other value as on.
  function isOff(value) {
    return (
      value === false ||
      (typeof value === "string" && value.toLowerCase() === "false")
    );
  }

  var addEventListener = Reveal.addEventListener;

  Reveal.addEventListener = function (type, listener, options) {
    if (type === "ready" && listener && listener.name === UPSTREAM_LISTENER) {
      var upstream = listener;
      listener = function (event) {
        var config = Reveal.getConfig().revealjsSpotlight;
        var settings =
          config && typeof config === "object" && !Array.isArray(config)
            ? config
            : {};
        if (isOff(settings.enabled)) {
          return;
        }
        Reveal.configure({ spotlight: settings });
        upstream.call(this, event);
      };
      Reveal.addEventListener = addEventListener;
    }
    return addEventListener.call(this, type, listener, options);
  };
})();
