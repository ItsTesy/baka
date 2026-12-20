(function () {
  'use strict';
  var BK = window.BK = window.BK || {};
  var h = BK.util.h;
  var t = function (s, v) { return BK.t(s, v); };

  var ICONS = {
    "menu-2": "M4 6l16 0|M4 12l16 0|M4 18l16 0",
    "arrow-left": "M5 12l14 0|M5 12l6 6|M5 12l6 -6",
    "day-clock": "M12 1.5a10.5 10.5 0 1 1 0 21a10.5 10.5 0 1 1 0-21M11 5.8a1 1 0 0 1 2 0v5.6l3.75 2.2a1 1 0 0 1-1 1.74L11 12.6Z",
    "day-week": "M5 3.5h1.3V2.4a1.2 1.2 0 0 1 2.4 0v1.1h6.6V2.4a1.2 1.2 0 0 1 2.4 0v1.1H19a3.5 3.5 0 0 1 3.5 3.5v11.5A3.5 3.5 0 0 1 19 22H5a3.5 3.5 0 0 1-3.5-3.5V7A3.5 3.5 0 0 1 5 3.5M3.5 9v9.5A1.5 1.5 0 0 0 5 20h14a1.5 1.5 0 0 0 1.5-1.5V9ZM6 11h2.5v2.5H6Zm4.75 0h2.5v2.5h-2.5Zm4.75 0H18v2.5h-2.5ZM6 15.5h2.5V18H6Zm4.75 0h2.5V18h-2.5Z",
    "day-marks": "M2 14q0-1.5 1.5-1.5H6q1.5 0 1.5 1.5v6q0 1.5-1.5 1.5H3.5Q2 21.5 2 20Zm7.25-5q0-1.5 1.5-1.5h2.5q1.5 0 1.5 1.5v11q0 1.5-1.5 1.5h-2.5q-1.5 0-1.5-1.5ZM16.5 4Q16.5 2.5 18 2.5h2.5Q22 2.5 22 4v16q0 1.5-1.5 1.5H18q-1.5 0-1.5-1.5Z",
    "day-mail": "M4 4.2h16q.9 0 1.65.48L12.9 12a1.4 1.4 0 0 1-1.8 0L2.35 4.68Q3.1 4.2 4 4.2ZM1.25 6.1l6.58 5.5-6.57 6a3 3 0 0 1-.26-1.2V7.3q0-.65.25-1.2ZM22.75 6.1q.25.55.25 1.2v9.1q0 .65-.26 1.2l-6.57-6ZM2.45 19l6.78-6.2.77.66a3.2 3.2 0 0 0 4 0l.77-.66 6.78 6.2q-.67.6-1.55.6H4q-.88 0-1.55-.6Z",
    "day-library": "M2 4.2A2.2 2.2 0 0 1 4.2 2h4.6A2.2 2.2 0 0 1 11 4.2v4.6A2.2 2.2 0 0 1 8.8 11H4.2A2.2 2.2 0 0 1 2 8.8Zm11 0A2.2 2.2 0 0 1 15.2 2h4.6A2.2 2.2 0 0 1 22 4.2v4.6a2.2 2.2 0 0 1-2.2 2.2h-4.6A2.2 2.2 0 0 1 13 8.8Zm-11 11A2.2 2.2 0 0 1 4.2 13h4.6a2.2 2.2 0 0 1 2.2 2.2v4.6A2.2 2.2 0 0 1 8.8 22H4.2A2.2 2.2 0 0 1 2 19.8Zm11 0a2.2 2.2 0 0 1 2.2-2.2h4.6a2.2 2.2 0 0 1 2.2 2.2v4.6a2.2 2.2 0 0 1-2.2 2.2h-4.6a2.2 2.2 0 0 1-2.2-2.2Z",
    "refresh": "M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4|M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4",
    "chevron-right": "M9 6l6 6l-6 6",
    "chevron-down": "M6 9l6 6l6 -6",
    "chevron-left": "M15 6l-6 6l6 6",
    "chevron-up": "M6 15l6 -6l6 6",
    "x": "M18 6l-12 12|M6 6l12 12",
    "camera": "M5 7h1a2 2 0 0 0 2 -2a1 1 0 0 1 1 -1h6a1 1 0 0 1 1 1a2 2 0 0 0 2 2h1a2 2 0 0 1 2 2v9a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-9a2 2 0 0 1 2 -2|M9 13a3 3 0 1 0 6 0a3 3 0 0 0 -6 0",
    "check": "M5 12l5 5l10 -10",
    "search": "M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0|M21 21l-6 -6",
    "filter": "M4 4h16v2.172a2 2 0 0 1 -.586 1.414l-4.414 4.414v7l-6 2v-8.5l-4.48 -4.928a2 2 0 0 1 -.52 -1.345v-2.227",
    "calendar": "M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12|M16 3v4|M8 3v4|M4 11h16|M11 15h1|M12 15v3",
    "calendar-event": "M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12|M16 3l0 4|M8 3l0 4|M4 11l16 0|M8 15h2v2h-2l0 -2",
    "clock": "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 7v5l3 3",
    "pencil": "M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4|M13.5 6.5l4 4",
    "mail": "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-10|M3 7l9 6l9 -6",
    "eye": "M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6",
    "eye-off": "M10.585 10.587a2 2 0 0 0 2.829 2.828|M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87|M3 3l18 18",
    "paperclip": "M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3l6.5 -6.5a3 3 0 0 0 -6 -6l-6.5 6.5a4.5 4.5 0 0 0 9 9l6.5 -6.5",
    "star": "M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873l-6.158 -3.245",
    "trash": "M4 7l16 0|M10 11l0 6|M14 11l0 6|M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12|M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3",
    "settings": "M10.325 4.317c.426 -1.756 2.924 -1.756 3.35 0a1.724 1.724 0 0 0 2.573 1.066c1.543 -.94 3.31 .826 2.37 2.37a1.724 1.724 0 0 0 1.065 2.572c1.756 .426 1.756 2.924 0 3.35a1.724 1.724 0 0 0 -1.066 2.573c.94 1.543 -.826 3.31 -2.37 2.37a1.724 1.724 0 0 0 -2.572 1.065c-.426 1.756 -2.924 1.756 -3.35 0a1.724 1.724 0 0 0 -2.573 -1.066c-1.543 .94 -3.31 -.826 -2.37 -2.37a1.724 1.724 0 0 0 -1.065 -2.572c-1.756 -.426 -1.756 -2.924 0 -3.35a1.724 1.724 0 0 0 1.066 -2.573c-.94 -1.543 .826 -3.31 2.37 -2.37c1 .608 2.296 .07 2.572 -1.065|M9 12a3 3 0 1 0 6 0a3 3 0 0 0 -6 0",
    "adjustments": "M4 10a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M6 4v4|M6 12v8|M10 16a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M12 4v10|M12 18v2|M16 7a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M18 4v1|M18 9v11",
    "shield-check": "M11.46 20.846a12 12 0 0 1 -7.96 -14.846a12 12 0 0 0 8.5 -3a12 12 0 0 0 8.5 3a12 12 0 0 1 -.09 7.06|M15 19l2 2l4 -4",
    "phone": "M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2",
    "phone-call": "M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5l1.5 -2.5l5 2v4a2 2 0 0 1 -2 2a16 16 0 0 1 -15 -15a2 2 0 0 1 2 -2|M15 7a2 2 0 0 1 2 2|M15 3a6 6 0 0 1 6 6",
    "world": "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M3.6 9h16.8|M3.6 15h16.8|M11.5 3a17 17 0 0 0 0 18|M12.5 3a17 17 0 0 1 0 18",
    "language": "M9 6.371c0 4.418 -2.239 6.629 -5 6.629|M4 6.371h7|M5 9c0 2.144 2.252 3.908 6 4|M12 20l4 -9l4 9|M19.1 18h-6.2|M6.694 3l.793 .582",
    "external-link": "M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6|M11 13l9 -9|M15 4h5v5",
    "plus": "M12 5l0 14|M5 12l14 0",
    "dots-vertical": "M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0|M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0|M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "info-circle": "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 9h.01|M11 12h1v4h1",
    "alert-triangle": "M12 9v4|M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636 -2.87l-8.106 -13.536a1.914 1.914 0 0 0 -3.274 0|M12 16h.01",
    "alert-circle": "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0|M12 8v4|M12 16h.01",
    "cloud-off": "M9.58 5.548c.24 -.11 .492 -.207 .752 -.286c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 .957 -.383 1.824 -1.003 2.454m-2.997 1.033h-11.343c-2.572 -.004 -4.657 -2.011 -4.657 -4.487c0 -2.475 2.085 -4.482 4.657 -4.482c.13 -.582 .37 -1.128 .7 -1.62|M3 3l18 18",
    "user": "M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0|M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2",
    "users": "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0|M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2|M16 3.13a4 4 0 0 1 0 7.75|M21 21v-2a4 4 0 0 0 -3 -3.85",
    "logout": "M14 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2|M9 12h12l-3 -3|M18 15l3 -3",
    "palette": "M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25|M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0|M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0|M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
    "code": "M7 8l-4 4l4 4|M17 8l4 4l-4 4|M14 4l-4 16",
    "download": "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2|M7 11l5 5l5 -5|M12 4l0 12",
    "upload": "M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2 -2v-2|M7 9l5 -5l5 5|M12 4l0 12",
    "share": "M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0|M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0|M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0|M8.7 10.7l6.6 -3.4|M8.7 13.3l6.6 3.4",
    "copy": "M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667l0 -8.666|M4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1",
    "bell": "M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3h-16a4 4 0 0 0 2 -3v-3a7 7 0 0 1 4 -6|M9 17v1a3 3 0 0 0 6 0v-1",
    "lock": "M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6|M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0|M8 11v-4a4 4 0 1 1 8 0v4",
    "list": "M9 6l11 0|M9 12l11 0|M9 18l11 0|M5 6l0 .01|M5 12l0 .01|M5 18l0 .01",
    "school": "M22 9l-10 -4l-10 4l10 4l10 -4v6|M6 10.6v5.4a6 3 0 0 0 12 0v-5.4",
    "backpack": "M5 18v-6a6 6 0 0 1 6 -6h2a6 6 0 0 1 6 6v6a3 3 0 0 1 -3 3h-8a3 3 0 0 1 -3 -3|M10 6v-1a2 2 0 1 1 4 0v1|M9 21v-4a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v4|M11 10h2",
    "home": "M5 12l-2 0l9 -9l9 9l-2 0|M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-7|M9 21v-6a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2v6",
    "file": "M14 3v4a1 1 0 0 0 1 1h4|M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2",
    "file-text": "M14 3v4a1 1 0 0 0 1 1h4|M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2|M9 9l1 0|M9 13l6 0|M9 17l6 0",
    "file-description": "M14 3v4a1 1 0 0 0 1 1h4|M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2|M9 17h6|M9 13h6",
    "checkbox": "M9 11l3 3l8 -8|M20 12v6a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2h9",
    "certificate": "M12 15a3 3 0 1 0 6 0a3 3 0 1 0 -6 0|M13 17.5v4.5l2 -1.5l2 1.5v-4.5|M10 19h-5a2 2 0 0 1 -2 -2v-10c0 -1.1 .9 -2 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -1 1.73|M6 9l12 0|M6 12l3 0|M6 15l2 0",
    "player-play": "M7 4v16l13 -8l-13 -8",
    "hexagon": "M19.875 6.27a2.225 2.225 0 0 1 1.125 1.948v7.284c0 .809 -.443 1.555 -1.158 1.948l-6.75 4.27a2.269 2.269 0 0 1 -2.184 0l-6.75 -4.27a2.225 2.225 0 0 1 -1.158 -1.948v-7.285c0 -.809 .443 -1.554 1.158 -1.947l6.75 -3.98a2.33 2.33 0 0 1 2.25 0l6.75 3.98h-.033",
    "map-2": "M12 18.5l-3 -1.5l-6 3v-13l6 -3l6 3l6 -3v7.5|M9 4v13|M15 7v5.5|M21.121 20.121a3 3 0 1 0 -4.242 0c.418 .419 1.125 1.045 2.121 1.879c1.051 -.89 1.759 -1.516 2.121 -1.879|M19 18v.01",
    "messages": "M21 14l-3 -3h-7a1 1 0 0 1 -1 -1v-6a1 1 0 0 1 1 -1h9a1 1 0 0 1 1 1v10|M14 15v2a1 1 0 0 1 -1 1h-7l-3 3v-10a1 1 0 0 1 1 -1h2",
    "door-exit": "M13 12v.01|M3 21h18|M5 21v-16a2 2 0 0 1 2 -2h7.5m2.5 10.5v7.5|M14 7h7m-3 -3l3 3l-3 3",
    "layout-board": "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -12|M4 9h8|M12 15h8|M12 4v16",
    "user-share": "M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0|M6 21v-2a4 4 0 0 1 4 -4h3|M16 22l5 -5|M21 21.5v-4.5h-4.5",
    "book": "M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0|M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0|M3 6l0 13|M12 6l0 13|M21 6l0 13",
    "home-edit": "M9 21v-6a2 2 0 0 1 2 -2h2c.645 0 1.218 .305 1.584 .78|M20 11l-8 -8l-9 9h2v7a2 2 0 0 0 2 2h4|M18.42 15.61a2.1 2.1 0 0 1 2.97 2.97l-3.39 3.42h-3v-3l3.42 -3.39",
    "shield": "M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3",
    "list-details": "M13 5h8|M13 9h5|M13 15h8|M13 19h5|M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4|M3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1l0 -4",
    "wallet": "M17 8v-3a1 1 0 0 0 -1 -1h-10a2 2 0 0 0 0 4h12a1 1 0 0 1 1 1v3m0 4v3a1 1 0 0 1 -1 1h-12a2 2 0 0 1 -2 -2v-12|M20 12v4h-4a2 2 0 0 1 0 -4h4",
    "urgent": "M8 16v-4a4 4 0 0 1 8 0v4|M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7|M6 17a1 1 0 0 1 1 -1h10a1 1 0 0 1 1 1v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1l0 -2",
    "notebook": "M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-11a1 1 0 0 1 -1 -1v-14a1 1 0 0 1 1 -1m3 0v18|M13 8l2 0|M13 12l2 0",
    "clipboard-check": "M9 5h-2a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-12a2 2 0 0 0 -2 -2h-2|M9 5a2 2 0 0 1 2 -2h2a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-2a2 2 0 0 1 -2 -2|M9 14l2 2l4 -4",
    "send": "M10 14l11 -11|M21 3l-6.5 18a.55 .55 0 0 1 -1 0l-3.5 -7l-7 -3.5a.55 .55 0 0 1 0 -1l18 -6.5",
    "thumb-up": "M7 11v8a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-7a1 1 0 0 1 1 -1h3a4 4 0 0 0 4 -4v-1a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1 -2 2h-7a3 3 0 0 1 -3 -3",
    "thumb-down": "M7 13v-8a1 1 0 0 0 -1 -1h-2a1 1 0 0 0 -1 1v7a1 1 0 0 0 1 1h3a4 4 0 0 1 4 4v1a2 2 0 0 0 4 0v-5h3a2 2 0 0 0 2 -2l-1 -5a2 3 0 0 0 -2 -2h-7a3 3 0 0 0 -3 3",
    "circle-check": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0|M9 12l2 2l4 -4",
    "circle-x": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0|M10 10l4 4m0 -4l-4 4",
    "sun": "M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0|M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7",
    "moon": "M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008",
    "device-mobile": "M6 5a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-14|M11 4h2|M12 17v.01",
    "books": "M5 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14|M9 5a1 1 0 0 1 1 -1h2a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1l0 -14|M5 8h4|M9 16h4|M13.803 4.56l2.184 -.53c.562 -.135 1.133 .19 1.282 .732l3.695 13.418a1.02 1.02 0 0 1 -.634 1.219l-.133 .041l-2.184 .53c-.562 .135 -1.133 -.19 -1.282 -.732l-3.695 -13.418a1.02 1.02 0 0 1 .634 -1.219l.133 -.041|M14 9l4 -1|M16 16l3.923 -.98",
    "user-circle": "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0|M9 10a3 3 0 1 0 6 0a3 3 0 1 0 -6 0|M6.168 18.849a4 4 0 0 1 3.832 -2.849h4a4 4 0 0 1 3.834 2.855",
    "switch-horizontal": "M16 3l4 4l-4 4|M10 7l10 0|M8 13l-4 4l4 4|M4 17l9 0",
    "arrows-sort": "M3 9l4 -4l4 4m-4 -4v14|M21 15l-4 4l-4 -4m4 4v-14",
    "mail-off": "M9 5h10a2 2 0 0 1 2 2v10m-2 2h-14a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2|M3 7l9 6l.565 -.377m2.435 -1.623l6 -4|M3 3l18 18",
    "history": "M12 8l0 4l2 2|M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5",
    "bug": "M9 9v-1a3 3 0 0 1 6 0v1|M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3|M3 13l4 0|M17 13l4 0|M12 20l0 -6|M4 19l3.35 -2|M20 19l-3.35 -2|M4 7l3.75 2.4|M20 7l-3.75 2.4",
    "typography": "M4 20l3 0|M14 20l7 0|M6.9 15l6.9 0|M10.2 6.3l5.8 13.7|M5 20l6 -16l2 0l7 16",
    "square-check": "M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14|M9 12l2 2l4 -4",
    "square": "M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-14",
    "layout-list": "M4 6a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -2|M4 16a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v2a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2l0 -2",
    "mark-1": "M12.5 17v-12l-3.5 3|M6 20h12",
    "semester": "M5 5l2 -1.5v6|M5.5 20l13 -16|M13.5 15.2a2 2 0 1 1 3.4 1.4l-3.4 3.4h4"
  };

  var SVGNS = 'http://www.w3.org/2000/svg';

  function icon(name, size, cls) {
    var svg = document.createElementNS(SVGNS, 'svg');
    var s = size || 24;
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', s);
    svg.setAttribute('height', s);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ic' + (cls ? ' ' + cls : ''));
    var d = ICONS[name] || ICONS['hexagon'];
    d.split('|').forEach(function (p) {
      var path = document.createElementNS(SVGNS, 'path');
      path.setAttribute('d', p);
      svg.appendChild(path);
    });
    return svg;
  }

  BK.icon = icon;

  var app, stage, bar, fresh, view, layer;
  var overlays = [];
  var titleEl, subEl, actionsEl, tabsSlot, leadBtn;
  var tabSizer, tabMenu, restoreSizer;
  var freshState = null;
  var freshTimer = null;

  function avatar(name, size, ring) {
    var s = size || 20;
    return h('span', {
      class: 'avatar' + (ring ? ' ring' : ''),
      style: { width: s + 'px', height: s + 'px', fontSize: 'min(' + Math.round(s * .42) + 'px * var(--fs), ' + Math.floor(s * .46) + 'px)' },
      'aria-hidden': 'true'
    }, BK.util.initials(name));
  }

  function profileAvatar(p, size, ring) {
    if (p && BK.mod('privacy')) return avatar(BK.maskedName(p), size, ring);
    var custom = p && p.id && BK.login && BK.login.avatar ? BK.login.avatar(p.id, size) : null;
    if (custom) {
      if (ring) custom.classList.add('ring');
      return custom;
    }
    return avatar(p ? (p === BK.profile ? BK.user.name() || p.name : p.name || p.username) : BK.user.name(), size, ring);
  }

  function oneTime(p) {
    return !!(p && p.oneTime);
  }

  function iconButton(name, label, onClick, cls) {
    return h('button', { class: 'icon-btn' + (cls ? ' ' + cls : ''), type: 'button', 'aria-label': t(label), title: t(label), onclick: onClick }, icon(name));
  }

  function init() {
    app = document.getElementById('app');
    if (!app) {
      app = h('div', { id: 'app' });
      document.body.appendChild(app);
    }
    bar = document.getElementById('appbar') || app.appendChild(h('header', { id: 'appbar' }));
    fresh = document.getElementById('fresh') || app.appendChild(h('div', { id: 'fresh' }));
    view = document.getElementById('view') || app.appendChild(h('main', { id: 'view' }));
    layer = document.getElementById('layer') || document.body.appendChild(h('div', { id: 'layer' }));
    bar.className = 'appbar';
    fresh.className = 'fresh';
    fresh.hidden = true;
    fresh.addEventListener('click', function () { BK.refresh(); });
    view.className = 'view';
    window.addEventListener('scroll', function () {
      bar.classList.toggle('scrolled', window.scrollY > 2);
    }, { passive: true });
    ['pointerdown', 'wheel', 'keydown'].forEach(function (name) {
      window.addEventListener(name, stopRestoring, { capture: true, passive: true });
    });
    var dock = document.getElementById('dock');
    var bars = new ResizeObserver(function (entries) {
      entries.forEach(function (entry) {
        var key = entry.target === bar ? '--bar-height' : '--dock-box';
        document.documentElement.style.setProperty(key, entry.target.offsetHeight + 'px');
      });
    });
    bars.observe(bar);
    bars.observe(dock);
    tabSizer = new ResizeObserver(function (entries) {
      var rail = entries[0].target.closest('.tabs');
      if (!rail || !rail.isConnected || !rail.clientWidth) return;
      var crowded = rail.scrollWidth > rail.clientWidth + 1;
      if (crowded && !tabMenu) {
        tabMenu = select({ title: 'Zobrazení', value: rail.querySelector('.on'),
          options: Array.from(rail.children, function (tab) {
            return { value: tab, label: Array.from(tab.children, function (el) { return el.textContent; }).join(' '), literal: true };
          }),
          onChange: function (tab) { tab.click(); }
        });
        tabMenu.el.setAttribute('aria-haspopup', 'dialog');
        tabsSlot.appendChild(tabMenu.el);
      }
      if (tabMenu) tabMenu.el.hidden = !crowded;
      rail.classList.toggle('folded', crowded);
    });
    var revealFrame = 0;
    var editable = 'input:not([type=checkbox],[type=radio],[type=range]), textarea, [contenteditable=true]';
    function revealField() {
      if (revealFrame || !document.documentElement.classList.contains('typing')) return;
      revealFrame = requestAnimationFrame(function () {
        revealFrame = 0;
        var field = document.activeElement;
        if (document.documentElement.classList.contains('typing') && field && field.matches(editable)) {
          field.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      });
    }
    BK.events.on('insets', revealField);
    document.addEventListener('focusin', revealField);
    if (BK.ios) {
      var editing = false;
      function syncEditing() {
        var focused = !!document.activeElement?.matches(editable);
        if (editing === focused) return;
        editing = focused;
        BK.native.call('editingField', focused);
      }
      document.addEventListener('focusin', syncEditing);
      document.addEventListener('focusout', function () { queueMicrotask(syncEditing); });
      BK.events.on('route', syncEditing);
      window.addEventListener('resize', revealField);
      // WebKit doesn't focus a tapped button. Remember the opener as its click bubbles.
      document.addEventListener('click', function (e) {
        var top = overlays[overlays.length - 1];
        if (!top) return;
        var parent = overlays[overlays.length - 2];
        var opener = e.target.closest('button, a[href], [role=button]');
        if (opener && (parent ? parent.el : app).contains(opener)) top.previous = opener;
      });
    }
    BK.events.on('freshness', setFreshness);
    var lastHash = '';
    BK.events.on('route', function (cur) {
      if (cur && cur.hash === lastHash) return;
      lastHash = cur ? cur.hash : '';
      freshState = null;
      renderFresh();
    });
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.isComposing) return;
      if (e.key === 'Escape' && BK.onBack) {
        if (e.repeat || BK.onBack()) e.preventDefault();
        return;
      }
      var top = overlays[overlays.length - 1];
      if (!top || e.key !== 'Tab') return;
      var focusable = Array.from(top.el.querySelectorAll('a[href],button,input,textarea,select,[tabindex],[contenteditable=true]')).filter(function (node) {
        return !node.disabled && !node.closest('[inert]') && node.getClientRects().length &&
          (node.tabIndex >= 0 || (node.isContentEditable && !node.hasAttribute('tabindex')));
      });
      var first = focusable[0] || top.el;
      var last = focusable[focusable.length - 1] || top.el;
      if (!top.el.contains(document.activeElement) || document.activeElement === top.el || document.activeElement === (e.shiftKey ? first : last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    });
    pullToRefresh();
  }

  function routeTitle(def, cur) {
    var v = typeof def.title === 'function' ? def.title(cur.params, cur.query) : def.title;
    return v ? t(v) : '';
  }

  function stopRestoring() {
    if (restoreSizer) restoreSizer.disconnect();
    restoreSizer = null;
  }

  function comesAfter(from, to) {
    return from.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING;
  }

  function routeMotion(cur) {
    if (!cur.motion || reducedMotion()) return '';
    // tab order is independent of which history entry was replaced
    var path = cur.hash.split('?')[0];
    for (var selected of app.querySelectorAll('nav:not([hidden]) > [aria-current="page"]')) {
      for (var link of selected.parentElement.children) {
        if (link !== selected && (link.hash === path || link.hash === cur.hash)) {
          return comesAfter(selected, link) ? 'forward' : 'back';
        }
      }
    }
    return cur.motion;
  }

  function mount(def, cur) {
    stopRestoring();
    closeAll();
    tabSizer.disconnect();
    tabMenu = null;
    var direction = routeMotion(cur);
    var motion = direction ? ' enter ' + direction : '';
    // reset while webkit still has the outgoing list's scroll range
    if (!cur.scrollY && window.scrollY) window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    bar.textContent = '';
    bar.className = 'appbar';
    view.textContent = '';
    view.className = 'view' + (def.cls ? ' ' + def.cls : '');
    var shell = def.shell || 'page';
    document.body.setAttribute('data-shell', shell);
    var modern = BK.uiStyle.current() === 'modern';
    var family = BK.themes.family();
    var apple = family === 'apple';
    titleEl = subEl = actionsEl = tabsSlot = leadBtn = null;
    if (shell === 'none') {
      bar.hidden = true;
    } else if (shell === 'home') {
      bar.hidden = false;
      bar.classList.add('home');
      var refresh = iconButton('refresh', 'Obnovit data', function () { BK.refresh(); }, 'refresh-btn');
      var who = h('button', { class: 'icon-btn avatar-btn', type: 'button', 'aria-label': t('Účty'), onclick: profileSheet },
        profileAvatar(BK.profile, apple ? 36 : family === 'material' ? 32 : 28, true));
      var search = BK.mod('quickSwitcher') ? iconButton('search', 'Hledat v aplikaci', BK.quickSwitcher) : null;
      actionsEl = h('div', { class: 'actions' });
      var group = modern && BK.profile && !BK.mod('privacy') && BK.profile.className;
      var badge = group ? h('span', { class: 'db-class' }, group) : null;
      var attendance = modern && family !== 'baka' ? h('div', { id: 'db-attendance' }) : null;
      if (apple || family === 'material') {
        bar.appendChild(h('div', { class: 'bar-row' }, who,
          h('div', { class: 'grow' }, badge, attendance),
          h('div', { class: 'day-tools' }, actionsEl, search, refresh)));
      } else {
        if (badge && family !== 'baka') who.prepend(badge);
        var title = modern ? h('h1', { class: 'baka-home-title' }, 'Baka') : null;
        bar.appendChild(h('div', { class: 'bar-row' },
          iconButton('menu-2', 'Menu', function () { drawer.open(); }), h('div', { class: 'grow' }, title, attendance),
          actionsEl, search, refresh, who));
      }
    } else {
      bar.hidden = false;
      var root = def.root || cur.hash === BK.home;
      leadBtn = root ? iconButton('menu-2', 'Menu', function () { drawer.open(); }) : iconButton(apple ? 'chevron-left' : 'arrow-left', 'Zpět', function () { BK.back(); });
      titleEl = h('h1', { class: 'bar-title' }, routeTitle(def, cur));
      subEl = h('div', { class: 'bar-sub' });
      actionsEl = h('div', { class: 'actions' });
      bar.appendChild(h('div', { class: 'bar-row' }, leadBtn, h('div', { class: 'bar-text' }, titleEl, subEl), actionsEl));
      setSubtitle(def.subtitle);
    }
    tabsSlot = h('div', { class: 'bar-tabs' });
    bar.appendChild(tabsSlot);
    var content = h('div', { class: 'page' });
    view.appendChild(content);
    // one animation clock for the header and content, never the dock
    if (stage) stage.remove();
    stage = h('div', { class: 'route-stage' + motion }, bar, fresh, view);
    app.prepend(stage);
    if (cur.scrollY) {
      // a loading skeleton may be shorter than the returning list
      restoreSizer = new ResizeObserver(function () {
        window.scrollTo({ left: 0, top: cur.scrollY, behavior: 'instant' });
        bar.classList.toggle('scrolled', window.scrollY > 2);
        if (Math.abs(window.scrollY - cur.scrollY) <= 1) stopRestoring();
      });
      restoreSizer.observe(view);
    }
    return content;
  }

  function setSubtitle(sub) {
    if (!subEl) return;
    subEl.textContent = '';
    if (sub === false || BK.mod('privacy') || (BK.uiStyle.current() === 'modern' && !sub && !BK.user.isParent() && BK.profiles.length < 2)) {
      subEl.hidden = true;
      return;
    }
    var name = typeof sub === 'string' ? sub : BK.user.name();
    if (typeof sub !== 'string' && BK.user.isParent() && BK.profile && BK.profile.students &&
        view.matches('.marks, .absence, .gdpr, .homework, .timetable, .subjects, .substitutions')) {
      name = BK.profile.students[0] || name;
    }
    subEl.hidden = !name;
    if (name) subEl.append(BK.ui.avatar ? BK.ui.avatar(name, 20) : avatar(name, 20), h('span', null, name));
  }

  function setTitle(title, sub) {
    if (titleEl && title !== undefined) titleEl.textContent = title;
    if (sub !== undefined) setSubtitle(sub);
  }

  function setActions(list) {
    if (!actionsEl) return;
    actionsEl.textContent = '';
    (list || []).forEach(function (a) {
      if (a instanceof Node) {
        actionsEl.appendChild(a);
        return;
      }
      var b = iconButton(a.icon, a.label, a.onClick);
      if (a.badge) b.appendChild(h('span', { class: 'dot-badge' }));
      if (a.active) b.classList.add('active');
      actionsEl.appendChild(b);
    });
  }

  function setTabs(el) {
    if (!tabsSlot) return;
    tabSizer.disconnect();
    tabMenu = null;
    tabsSlot.textContent = '';
    if (!el) return;
    tabsSlot.appendChild(el);
    if (el.classList.contains('tabs')) {
      tabSizer.observe(el);
      for (var tab of el.children) tabSizer.observe(tab);
    }
    revealTab(el.querySelector('[aria-selected="true"]'));
  }

  function revealTab(tab) {
    if (!tab || !tab.isConnected) return;
    var rail = tab.parentElement;
    if (tabMenu && rail.parentElement === tabsSlot) tabMenu.value(tab);
    if (tab.offsetLeft < rail.scrollLeft) rail.scrollLeft = tab.offsetLeft;
    else if (tab.offsetLeft + tab.offsetWidth > rail.scrollLeft + rail.clientWidth) {
      rail.scrollLeft = tab.offsetLeft + tab.offsetWidth - rail.clientWidth;
    }
  }

  function setFreshness(st) {
    if (!st) return;
    if (st.loading) {
      bar.classList.add('loading');
      if (st.ts) freshState = Object.assign({}, freshState || {}, { ts: st.ts });
    } else {
      bar.classList.remove('loading');
      if (st.error) {
        if (st.stale && freshState) {
          freshState.offline = true;
          freshState.serverDown = !st.error.bridge && navigator.onLine !== false;
        } else freshState = null;
      } else freshState = st;
    }
    renderFresh();
  }

  function stamp(ts) {
    var d = new Date(ts);
    var u = BK.util;
    return u.sameDay(d, new Date()) ? u.fmtTime(d) : u.fmtDate(d, false) + ' ' + u.fmtTime(d);
  }

  function renderFresh() {
    clearTimeout(freshTimer);
    if (!fresh) return;
    var st = freshState;
    if (!st || !st.ts || !st.offline) {
      fresh.hidden = true;
      return;
    }
    fresh.hidden = false;
    fresh.textContent = '';
    fresh.className = 'fresh';
    var text;
    if (st.serverDown) {
      fresh.classList.add('down');
      text = t('Bakaláři nejsou dostupné, data z {time}', { time: stamp(st.ts) });
    } else {
      fresh.classList.add('off');
      text = t('Offline, data z {time}', { time: stamp(st.ts) });
    }
    fresh.append(h('span', { class: 'fdot' }), h('span', null, text));
    freshTimer = setTimeout(renderFresh, 60000);
  }

  function push(entry) {
    entry.previous = document.activeElement;
    var top = overlays[overlays.length - 1];
    (top ? top.el.parentElement : app).inert = true;
    overlays.push(entry);
    document.body.classList.add('locked');
    var title = entry.el.querySelector('h2');
    if (title) entry.el.setAttribute('aria-label', title.textContent);
    entry.el.tabIndex = -1;
    entry.el.focus({ preventScroll: true });
  }

  function pop(entry) {
    var i = overlays.indexOf(entry);
    if (i < 0) return;
    overlays.splice(i, 1);
    entry.el.parentElement.inert = true;
    if (i !== overlays.length) {
      overlays[i].previous = entry.previous;
      return;
    }
    var top = overlays[i - 1];
    (top ? top.el.parentElement : app).inert = false;
    if (!top) document.body.classList.remove('locked');
    if (entry.previous && entry.previous.isConnected) entry.previous.focus({ preventScroll: true });
    if (top && !top.el.contains(document.activeElement)) top.el.focus({ preventScroll: true });
  }

  function closeTop() {
    var top = overlays[overlays.length - 1];
    if (!top) return false;
    if (top.locked) return true;
    top.close();
    return true;
  }

  function closeAll() {
    overlays.slice().reverse().forEach(function (o) { o.close(true); });
  }

  function scrim(onClick) {
    return h('div', { class: 'scrim', onclick: onClick });
  }

  function animateOut(el, cls, done) {
    el.classList.add(cls);
    if (reducedMotion()) return done();
    var parts = el.classList.contains('overlay') ? el.children : [el];
    var exits = [];
    for (var part of parts) {
      part.getAnimations().forEach(function (a) {
        if (a.effect.getTiming().iterations !== Infinity) exits.push(a.finished);
      });
    }
    Promise.allSettled(exits).then(done);
  }

  var motionQuery = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  function reducedMotion() {
    var root = document.documentElement;
    return root.classList.contains('reduce-motion') || root.getAttribute('data-motion') === 'off' || !!(motionQuery && motionQuery.matches);
  }

  var touchControls = 'input, textarea, select, [contenteditable=true]';
  // Lesson rows fill the swipeable day list; their tap action isn't a separate control.
  if (BK.ios) touchControls += ', label, button:not(.tt-drow), a[href], [role=button], [role=slider]';

  function canTrack(e) {
    // Leave the leading edge to UIKit even when WebKit also delivers touchend.
    return !e.defaultPrevented && e.touches.length === 1 && (!BK.ios || e.touches[0].clientX > 32);
  }

  function scrolled(target, boundary) {
    for (var node = target; node && node !== boundary; node = node.parentElement) {
      if (node.scrollTop > 0) return true;
    }
    return false;
  }

  function dragDismiss(panel, wrap, o) {
    var sc = wrap.querySelector('.scrim');
    var horiz = o.axis === 'x';
    var x0 = 0;
    var y0 = 0;
    var d = 0;
    var size = 1;
    var state = -1;
    var samples = [];
    function pos(t) { return horiz ? t.clientX : t.clientY; }
    function paint(v) {
      d = v;
      panel.style.transform = v ? (horiz ? 'translateX(' : 'translateY(') + (v * o.sign) + 'px)' : '';
      if (sc) sc.style.opacity = String(Math.max(0, 1 - v / size));
    }
    function settle(to, done) {
      var ms = reducedMotion() ? 0 : Math.round(Math.min(260, Math.max(140, Math.abs(to - d) * 0.9)));
      var tr = 'transform ' + ms + 'ms var(--ease)';
      panel.style.transition = tr;
      if (sc) sc.style.transition = 'opacity ' + ms + 'ms var(--ease)';
      paint(to);
      var fin = false;
      var end = function () {
        if (fin) return;
        fin = true;
        panel.style.transition = '';
        if (sc) sc.style.transition = '';
        if (done) done();
      };
      if (!ms) end();
      else {
        panel.addEventListener('transitionend', function f(e) {
          if (e.target !== panel) return;
          panel.removeEventListener('transitionend', f);
          end();
        });
        setTimeout(end, ms + 60);
      }
    }
    function cancel() {
      if (state === 1) settle(0);
      state = -1;
    }
    panel.addEventListener('touchstart', function (e) {
      if (!canTrack(e) || wrap.inert || o.locked() || (o.canStart && !o.canStart(e))) return cancel();
      if (panel.getAnimations().some(function (an) { return an.playState === 'running'; })) return cancel();
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      state = 0;
      samples = [];
    }, { passive: true });
    panel.addEventListener('touchmove', function (e) {
      if (state < 0) return;
      if (e.touches.length !== 1 || !e.cancelable || e.defaultPrevented || wrap.inert) return cancel();
      var t = e.touches[0];
      var dx = t.clientX - x0;
      var dy = t.clientY - y0;
      if (state === 0) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        var along = horiz ? dx : dy;
        var across = horiz ? dy : dx;
        if (along * o.sign <= 0 || Math.abs(along) < Math.abs(across) * 1.2) {
          state = -1;
          return;
        }
        state = 1;
        size = (horiz ? panel.offsetWidth : panel.offsetHeight) || 1;
        panel.style.transition = 'none';
        if (sc) sc.style.transition = 'none';
      }
      e.preventDefault();
      var v = Math.max(0, (pos(t) - (horiz ? x0 : y0)) * o.sign);
      samples.push({ v: v, t: e.timeStamp || Date.now() });
      if (samples.length > 6) samples.shift();
      paint(v);
    }, { passive: false });
    function release(e) {
      if (state !== 1 || e.touches.length || e.defaultPrevented || wrap.inert) return cancel();
      state = -1;
      var vel = 0;
      if (samples.length > 1) {
        var a = samples[0];
        var b = samples[samples.length - 1];
        if (b.t - a.t > 0) vel = (b.v - a.v) / (b.t - a.t);
      }
      var go = !o.locked() && ((vel > 0.3 && d > 16) || (d > size * 0.35 && vel > -0.2));
      if (!go) {
        settle(0);
        return;
      }
      wrap.classList.add('dragged');
      var ms = reducedMotion() ? 0 : Math.round(Math.min(240, Math.max(120, (size - d) / Math.max(vel, 1.2))));
      panel.style.transition = 'transform ' + ms + 'ms var(--ease)';
      if (sc) sc.style.transition = 'opacity ' + ms + 'ms var(--ease)';
      paint(size);
      o.dismiss();
    }
    panel.addEventListener('touchend', release);
    panel.addEventListener('touchcancel', cancel);
  }

  function sheet(opts) {
    opts = opts || {};
    var body = h('div', { class: 'sheet-body' });
    var head = opts.title ? h('div', { class: 'sheet-head' }, h('h2', null, t(opts.title)), opts.headAction || null) : null;
    var panel = h('div', { class: 'sheet' + (opts.cls ? ' ' + opts.cls : ''), role: 'dialog', 'aria-modal': 'true',
      'aria-label': opts.title ? t(opts.title) : null },
      h('div', { class: 'grab' }), head, body);
    if (opts.content) append(body, opts.content);
    var foot = null;
    if (opts.actions && opts.actions.length) {
      foot = h('div', { class: 'sheet-foot' }, opts.actions);
      panel.appendChild(foot);
    }
    var wrap = h('div', { class: 'overlay' }, scrim(function () { if (!entry.locked) entry.close(); }), panel);
    var entry = {
      el: panel,
      body: body,
      foot: foot,
      locked: false,
      close: function (silent) {
        if (entry.closed) return;
        entry.closed = true;
        pop(entry);
        var done = function () { wrap.remove(); };
        if (silent) done();
        else animateOut(wrap, 'leaving', done);
        if (opts.onClose) opts.onClose();
      }
    };
    layer.appendChild(wrap);
    push(entry);
    dragDismiss(panel, wrap, {
      axis: 'y',
      sign: 1,
      canStart: function (e) {
        return !e.target.closest(touchControls + ', .no-swipe, .hscroll') && !scrolled(e.target, wrap);
      },
      locked: function () { return entry.locked; },
      dismiss: function () { entry.close(); }
    });
    return entry;
  }

  function append(el, content) {
    if (Array.isArray(content)) content.forEach(function (c) { append(el, c); });
    else if (content instanceof Node) el.appendChild(content);
    else if (content !== undefined && content !== null && content !== false) el.appendChild(document.createTextNode(String(content)));
  }

  var dialogId = 0;
  function dialog(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var result = null;
      var actions = (opts.actions || [{ label: 'OK', value: true }]).map(function (a) {
        return button({
          label: a.label,
          kind: a.kind || 'tertiary',
          onClick: function () {
            result = a.value;
            entry.close();
          }
        });
      });
      var description = opts.body && typeof opts.body === 'string' ? 'dialog-body-' + (++dialogId) : null;
      var box = h('div', { class: 'dialog', role: 'alertdialog', 'aria-modal': 'true', 'aria-describedby': description },
        opts.title ? h('h2', null, t(opts.title)) : null,
        opts.body ? h('div', { class: 'dialog-body', id: description }, description ? t(opts.body) : opts.body) : null,
        h('div', { class: 'dialog-actions' }, actions));
      var wrap = h('div', { class: 'overlay center' }, scrim(function () { if (!entry.locked) entry.close(); }), box);
      var entry = {
        el: box,
        locked: opts.dismissible === false,
        close: function (silent) {
          if (entry.closed) return;
          entry.closed = true;
          pop(entry);
          if (silent) wrap.remove();
          else animateOut(wrap, 'leaving', function () { wrap.remove(); });
          resolve(result);
        }
      };
      layer.appendChild(wrap);
      push(entry);
    });
  }

  function serverMessage(body) {
    if (!body) return '';
    try {
      var p = JSON.parse(body);
      return typeof p === 'string' ? p : (p && (p.Message || p.message)) || '';
    } catch (e) { return ''; }
  }

  function isJson(s) {
    try { JSON.parse(s); return true; } catch (e) { return false; }
  }

  function errorText(err) {
    var later = t('Váš požadavek nelze nyní zpracovat. Zkuste to prosím později.');
    if (!err || err.bridge) return later;
    if (err.authRequired) {
      var p = BK.profile || {};
      return t('Přihlášení pro Váš účet {name} vypršelo. Vložte prosím heslo znovu.', { name: p.name || p.username || '' }).replace('  ', ' ');
    }
    if (err.status === 403) return t('Nemáte oprávnění k provedení této akce');
    if (err.status === 404) return t('Položka nenalezena.');
    if (err.status === 426) return t('Škola nemá nainstalovanou aktuální verzi systému. Prosím, obraťte se na školu.');
    if (err.offline) return navigator.onLine === false ? t('Ztráta připojení!') : t('Nepodařilo se kontaktovat školní server. Zkontrolujte svoje připojení k internetu.');
    if (err.status >= 500 && err.status < 600 && !serverMessage(err.body)) return t('Došlo k vnitřní chybě serveru. Zkuste to prosím později.');
    var msg = serverMessage(err.body);
    if (msg) return msg;
    if (err.body && err.body.length < 400 && !/<html/i.test(err.body) && !isJson(err.body)) return err.body;
    return err.message || later;
  }

  function confirmWrite(opts) {
    opts = opts || {};
    var session = BK.session;
    return new Promise(function (resolve) {
      var done = false;
      var errBox = h('div', { class: 'write-error', hidden: true, role: 'alert' });
      var rows = (opts.summary || []).map(function (r) {
        return h('div', { class: 'kv' }, h('span', { class: 'k' }, t(r[0])), h('span', { class: 'v' }, r[1] instanceof Node ? r[1] : String(r[1] === undefined || r[1] === null ? '' : r[1])));
      });
      var cancel = button({ label: 'Zrušit', kind: 'tertiary', onClick: function () { s.close(); } });
      var go = button({
        label: opts.confirmLabel || 'Odeslat',
        kind: opts.danger ? 'danger' : 'primary',
        size: 'l',
        block: true,
        onClick: function () {
          if (go.disabled) return;
          errBox.hidden = true;
          go.disabled = true;
          cancel.disabled = true;
          go.classList.add('busy');
          s.locked = true;
          Promise.resolve().then(function () {
            if (session !== BK.session) throw new Error('profile_changed');
            return opts.run();
          }).then(function (res) {
            if (session !== BK.session) return;
            done = true;
            s.locked = false;
            s.close();
            if (opts.successText) toast(t(opts.successText));
            resolve(res === undefined ? true : res);
          }, function (err) {
            s.locked = false;
            go.disabled = false;
            cancel.disabled = false;
            go.classList.remove('busy');
            errBox.textContent = errorText(err);
            errBox.hidden = false;
          });
        }
      });
      var s = sheet({
        title: opts.title || 'Potvrzení',
        content: [opts.text ? h('p', { class: 'sheet-text' }, t(opts.text)) : null, rows.length ? h('div', { class: 'kv-list' }, rows) : null, errBox],
        actions: [go, cancel],
        cls: 'confirm',
        onClose: function () { if (!done) resolve(null); }
      });
    });
  }

  var toastEl = null;
  var toastTimer = null;
  function toast(text, opts) {
    opts = opts || {};
    if (toastEl) toastEl.remove();
    clearTimeout(toastTimer);
    toastEl = h('div', { class: 'toast', role: 'status' }, h('span', null, text),
      opts.action ? h('button', { type: 'button', class: 'toast-action', onclick: function () {
        if (opts.onAction) opts.onAction();
        hide();
      } }, t(opts.action)) : null);
    document.body.appendChild(toastEl);
    var el = toastEl;
    function hide() {
      if (el.parentNode) animateOut(el, 'leaving', function () { el.remove(); });
    }
    toastTimer = setTimeout(hide, opts.ms || 3200);
    return hide;
  }

  function button(o) {
    o = o || {};
    var b = h('button', {
      type: o.type || 'button',
      class: 'btn ' + (o.kind || 'primary') + ' ' + (o.size || 'm') + (o.block ? ' block' : '') + (o.cls ? ' ' + o.cls : ''),
      onclick: o.onClick,
      disabled: !!o.disabled
    }, o.icon ? icon(o.icon, o.size === 's' ? 16 : 20) : null, o.label ? h('span', null, t(o.label)) : null, h('span', { class: 'spin' }));
    return b;
  }

  function card(children, o) {
    o = o || {};
    var el = h(o.href ? 'a' : 'div', {
      class: 'card' + (o.dense ? ' dense' : '') + (o.flush ? ' flush' : '') + (o.onClick || o.href ? ' tappable' : '') + (o.cls ? ' ' + o.cls : ''),
      href: o.href,
      onclick: o.onClick,
      role: o.onClick && !o.href ? 'button' : null,
      tabindex: o.onClick && !o.href ? '0' : null,
      onkeydown: o.onClick && !o.href ? function (e) {
        if (e.target !== el || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        el.click();
      } : null
    });
    append(el, children);
    return el;
  }

  function section(title, action) {
    return h('div', { class: 'section' }, h('h3', null, t(title)), action || null);
  }

  function row(o) {
    o = o || {};
    var lead = null;
    if (o.lead) lead = o.lead;
    else if (o.avatar) lead = avatar(o.avatar, 40);
    else if (o.icon) lead = h('span', { class: 'row-icon', style: o.iconColor ? { color: 'var(' + o.iconColor + ')' } : null }, icon(o.icon));
    var trail = [];
    if (o.value !== undefined && o.value !== null) trail.push(h('span', { class: 'row-value' }, o.value));
    if (o.badge) trail.push(badge(o.badge));
    if (o.trailing) trail.push(o.trailing);
    if (o.chevron || ((o.onClick || o.href) && o.chevron !== false && !o.trailing)) trail.push(icon('chevron-right', 20, 'chev'));
    var el = h(o.href ? 'a' : (o.onClick ? 'button' : 'div'), {
      class: 'row' + (o.meta ? ' two' : '') + (o.onClick || o.href ? ' tappable' : '') + (o.active ? ' active' : '') + (o.cls ? ' ' + o.cls : ''),
      href: o.href,
      type: o.onClick && !o.href ? 'button' : null,
      onclick: o.onClick
    }, lead, h('span', { class: 'row-text' },
      h('span', { class: 'row-title' }, o.title),
      o.meta ? h('span', { class: 'row-meta' }, o.meta) : null), trail.length ? h('span', { class: 'row-trail' }, trail) : null);
    return el;
  }

  function list(rows, o) {
    return card(rows, Object.assign({ flush: true, cls: 'list' }, o || {}));
  }

  function moveSelection(from, to) {
    if (!to.isConnected) return;
    var dx = from.offsetLeft - to.offsetLeft;
    var dy = from.offsetTop - to.offsetTop;
    to.style.setProperty('--from-x', dx + 'px');
    to.style.setProperty('--from-y', dy + 'px');
    to.classList.add('travel');
    from.classList.remove('travel');
  }

  function selectionKey(e) {
    var group = e.currentTarget;
    var button = e.target;
    var next;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = button.nextElementSibling || group.firstElementChild;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = button.previousElementSibling || group.lastElementChild;
    else if (e.key === 'Home') next = group.firstElementChild;
    else if (e.key === 'End') next = group.lastElementChild;
    else return;
    e.preventDefault();
    next.focus();
    next.click();
  }

  function tabs(o) {
    var items = o.items || [];
    var value = o.value !== undefined ? o.value : (items[0] && items[0].id);
    var btns = {};
    var bar2 = h('div', { class: 'tabs', role: 'tablist' });
    items.forEach(function (it) {
      var b = h('button', { type: 'button', role: 'tab', class: 'tab', onclick: function () { set(it.id, true); } },
        h('span', null, t(it.label)), it.badge ? badge(it.badge) : null);
      btns[it.id] = b;
      bar2.appendChild(b);
    });
    function set(id, user) {
      if (!btns[id]) return;
      var changed = id !== value;
      var from = user && changed && !reducedMotion() && btns[value];
      var panel = from && (o.swipe || o.panel);
      // clear before revealTab measures, so repeated steps in one direction replay
      if (panel) panel.classList.remove('bk-next', 'bk-prev');
      items.forEach(function (it) {
        var on = it.id === id;
        btns[it.id].classList.toggle('on', on);
        btns[it.id].setAttribute('aria-selected', on ? 'true' : 'false');
        btns[it.id].tabIndex = on ? 0 : -1;
      });
      if (from && !bar2.classList.contains('folded')) moveSelection(from, btns[id]);
      revealTab(btns[id]);
      if (panel) panel.classList.add(comesAfter(from, btns[id]) ? 'bk-next' : 'bk-prev');
      value = id;
      if (user && changed && o.onChange) o.onChange(id);
    }
    bar2.addEventListener('keydown', selectionKey);
    set(value, false);
    if (o.swipe) swipe(o.swipe, function (dir) {
      var i = -1;
      items.forEach(function (it, j) { if (it.id === value) i = j; });
      var n = items[i + dir];
      if (n) set(n.id, true);
    });
    return { el: bar2, set: function (id) { set(id, false); }, value: function () { return value; } };
  }

  function swipe(el, fn) {
    var start, scrollY;
    function cancel() { start = null; }
    el.addEventListener('touchstart', function (e) {
      if (!canTrack(e)) return cancel();
      var block = e.target.closest(touchControls + ', .hscroll, .no-swipe');
      if (block && el.contains(block)) return cancel();
      start = e.touches[0];
      scrollY = window.scrollY;
    }, { passive: true });
    el.addEventListener('touchmove', function (e) {
      if (!start) return;
      if (e.defaultPrevented || e.touches.length !== 1) return cancel();
      var point = e.touches[0];
      var dy = Math.abs(point.clientY - start.clientY);
      if (dy > 8 && dy >= Math.abs(point.clientX - start.clientX)) cancel();
    }, { passive: true });
    el.addEventListener('touchcancel', cancel);
    el.addEventListener('touchend', function (e) {
      var first = start;
      cancel();
      if (!first || e.touches.length || e.defaultPrevented || !el.isConnected || el.closest('[inert]') ||
          Math.abs(window.scrollY - scrollY) > 2) return;
      var end = e.changedTouches[0];
      if (!end || end.identifier !== first.identifier) return;
      var dx = end.clientX - first.clientX;
      var dy = end.clientY - first.clientY;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) fn(dx < 0 ? 1 : -1);
    });
  }

  function segmented(o) {
    var value = o.value;
    var el = h('div', { class: 'seg' + (o.pill ? ' pill' : ''), role: 'radiogroup' });
    var btns = (o.items || []).map(function (it) {
      var b = h('button', { type: 'button', role: 'radio', class: 'seg-btn', onclick: function () {
        if (value === it.id) return;
        set(it.id);
        if (o.onChange) o.onChange(it.id);
      } }, t(it.label));
      b.dataset.id = String(it.id);
      el.appendChild(b);
      return b;
    });
    function set(id) {
      value = id;
      btns.forEach(function (b) {
        var on = b.dataset.id === String(id);
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
    }
    el.addEventListener('keydown', selectionKey);
    set(value);
    return { el: el, set: set, value: function () { return value; } };
  }

  function chip(o) {
    var el = h('button', { type: 'button', class: 'chip' + (o.selected ? ' on' : '') + (o.onRemove ? ' removable' : ''), onclick: o.onClick, 'aria-pressed': o.onRemove ? null : (o.selected ? 'true' : 'false') },
      o.icon ? icon(o.icon, 16) : null, h('span', null, t(o.label)),
      o.onRemove ? h('span', { class: 'chip-x', role: 'button', 'aria-label': t('Odebrat'), onclick: function (e) { e.stopPropagation(); o.onRemove(); } }, icon('x', 14)) : null);
    return el;
  }

  function tag(text, color) {
    return h('span', { class: 'tag', style: color ? { '--c': 'var(' + color + ')' } : null }, t(text));
  }

  function badge(n) {
    if (!n) return null;
    return h('span', { class: 'badge' }, n > 99 ? '99+' : String(n));
  }

  function empty(iconName, text, action) {
    return h('div', { class: 'state' }, iconName ? icon(iconName, 48) : null, h('p', null, text), action || null);
  }

  function errorState(err, retry) {
    return h('div', { class: 'state error' }, h('p', { class: 'state-title' }, t('Načítání se nezdařilo')), h('p', { class: 'state-sub' }, errorText(err)),
      retry ? button({ label: 'Obnovit data', kind: 'secondary', onClick: retry }) : null);
  }

  function offlineState(retry) {
    return h('div', { class: 'state' }, h('p', null, t('Ztráta připojení!')),
      retry ? button({ label: 'Obnovit data', kind: 'secondary', onClick: retry }) : null);
  }

  function skeleton(kind) {
    var wrap = h('div', { class: 'skel-wrap', 'aria-busy': 'true', 'aria-label': t('Načítám') });
    if (kind === 'grid') {
      for (var i = 0; i < 9; i++) wrap.appendChild(h('div', { class: 'skel-tile' }, h('span', { class: 'skel sq' }), h('span', { class: 'skel line s' })));
      wrap.classList.add('grid');
      return wrap;
    }
    var n = kind === 'lines' ? 1 : 4;
    for (var j = 0; j < n; j++) {
      wrap.appendChild(card([
        h('span', { class: 'skel line w60' }),
        h('span', { class: 'skel line w90' }),
        h('span', { class: 'skel line w40' })
      ], { cls: 'skel-card' }));
    }
    return wrap;
  }

  function field(o) {
    o = o || {};
    var id = 'f' + Math.random().toString(36).slice(2, 8);
    var multi = o.type === 'textarea';
    var input = h(multi ? 'textarea' : 'input', {
      id: id,
      class: 'field-input',
      type: multi ? null : (o.type || 'text'),
      name: o.name,
      placeholder: o.placeholder ? t(o.placeholder) : ' ',
      autocomplete: o.autocomplete || 'off',
      inputmode: o.inputmode,
      maxlength: o.maxlength,
      rows: multi ? (o.rows || 5) : null,
      readonly: !!o.readonly,
      disabled: !!o.disabled,
      spellcheck: o.spellcheck === false ? 'false' : null
    });
    if (o.value !== undefined && o.value !== null) input.value = o.value;
    var box = h('div', { class: 'field' + (multi ? ' multi' : '') + (o.readonly ? ' ro' : '') + (o.mono ? ' mono' : '') },
      input, o.label ? h('label', { for: id, class: 'field-label' }, t(o.label)) : null);
    if (o.type === 'password') {
      var eye = h('button', { type: 'button', class: 'field-eye', 'aria-label': t('Zobrazit heslo'), 'aria-pressed': 'false', onclick: function () {
        var show = input.type === 'password';
        eye.setAttribute('aria-pressed', String(show));
        input.type = show ? 'text' : 'password';
        eye.textContent = '';
        eye.appendChild(icon(show ? 'eye-off' : 'eye', 22));
      } }, icon('eye', 22));
      box.appendChild(eye);
      box.classList.add('has-trail');
    }
    var help = h('div', { class: 'field-help' });
    var msg = h('span', { id: id + '-help', class: 'field-msg', 'aria-live': 'polite' }, o.helper ? t(o.helper) : '');
    input.setAttribute('aria-describedby', msg.id);
    var counter = o.maxlength && o.counter !== false ? h('span', { class: 'field-count' }) : null;
    help.append(msg);
    if (counter) help.append(counter);
    var date = o.type === 'date' && h('span', { class: 'date-value', 'aria-hidden': 'true' });
    if (date) box.appendChild(date);
    function syncValue() {
      if (counter) counter.textContent = input.value.length + '/' + o.maxlength;
      if (date) date.textContent = input.value ? BK.util.fmtDate(input.value) : '';
    }
    syncValue();
    input.addEventListener('input', function () {
      syncValue();
      if (box.classList.contains('err')) setError('');
      if (o.onInput) o.onInput(input.value);
    });
    if (o.onEnter && !multi) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') o.onEnter(input.value); });
    var wrap = h('div', { class: 'field-wrap' }, box, help);
    function setError(m) {
      box.classList.toggle('err', !!m);
      input.setAttribute('aria-invalid', String(!!m));
      msg.textContent = m || (o.helper ? t(o.helper) : '');
      msg.classList.toggle('err', !!m);
    }
    if (o.error) setError(o.error);
    return {
      el: wrap,
      input: input,
      value: function (v) {
        if (v !== undefined) {
          input.value = v;
          syncValue();
        }
        return input.value;
      },
      setError: setError,
      focus: function () { input.focus(); }
    };
  }

  function checkbox(o) {
    var input = h('input', { type: 'checkbox', class: 'cb-input' });
    input.checked = !!o.checked;
    input.addEventListener('change', function () { if (o.onChange) o.onChange(input.checked); });
    var el = h('label', { class: 'cb' + (o.cls ? ' ' + o.cls : '') }, input, h('span', { class: 'cb-box' }, icon('check', 16)), o.label ? h('span', { class: 'cb-label' }, t(o.label)) : null);
    return { el: el, input: input, checked: function () { return input.checked; } };
  }

  function toggle(o) {
    var input = h('input', { type: 'checkbox', role: 'switch', class: 'sw-input' });
    input.checked = !!o.checked;
    input.disabled = !!o.disabled;
    input.addEventListener('change', function () { if (o.onChange) o.onChange(input.checked); });
    var el = h('label', { class: 'sw-row' },
      h('span', { class: 'sw-text' }, h('span', { class: 'sw-label' }, t(o.label)), o.meta ? h('span', { class: 'row-meta' }, t(o.meta)) : null),
      input, h('span', { class: 'sw' }, h('span', { class: 'sw-knob' })));
    return { el: el, input: input, checked: function () { return input.checked; } };
  }

  function slider(o) {
    var input = h('input', { type: 'range', class: 'slider', min: o.min, max: o.max, step: o.step || 1, 'aria-label': o.label ? t(o.label) : null });
    input.value = o.value;
    var out = h('span', { class: 'slider-val' });
    function upd() {
      out.textContent = o.format ? o.format(+input.value) : input.value;
      var p = (input.value - o.min) / (o.max - o.min) * 100;
      input.style.setProperty('--p', p + '%');
    }
    upd();
    input.addEventListener('input', function () {
      upd();
      if (o.onInput) o.onInput(+input.value);
    });
    input.addEventListener('change', function () { if (o.onChange) o.onChange(+input.value); });
    return { el: h('div', { class: 'slider-wrap' }, o.label ? h('span', { class: 'slider-label' }, t(o.label)) : null, input, out), input: input };
  }

  function select(o) {
    var value = o.value;
    var valEl = h('span', { class: 'select-val' });
    function optionLabel(it) { return it.literal ? it.label : t(it.label); }
    function label() {
      var it = (o.options || []).find(function (x) { return x.value === value; });
      valEl.textContent = it ? optionLabel(it) : (o.placeholder ? t(o.placeholder) : '');
      valEl.classList.toggle('ph', !it);
    }
    label();
    var el = h('button', { type: 'button', class: 'select', onclick: function () {
      var s = sheet({
        title: o.title || o.label,
        content: h('div', { class: 'pick-list' }, (o.options || []).map(function (it) {
          return row({
            title: optionLabel(it),
            meta: it.meta,
            active: it.value === value,
            trailing: it.value === value ? icon('check', 20, 'pick-check') : h('span'),
            onClick: function () {
              value = it.value;
              label();
              s.close();
              if (o.onChange) o.onChange(value);
            }
          });
        }))
      });
    } }, o.label ? h('span', { class: 'select-label' }, t(o.label)) : null, valEl, icon('chevron-down', 20, 'chev'));
    return { el: el, value: function (v) { if (v !== undefined) { value = v; label(); } return value; } };
  }

  function dateField(o) {
    var f = field({ label: o.label, type: 'date', value: o.value ? BK.util.dateOnly(o.value) : '' });
    if (o.min) f.input.min = BK.util.dateOnly(o.min);
    if (o.max) f.input.max = BK.util.dateOnly(o.max);
    f.input.addEventListener('change', function () { if (o.onChange) o.onChange(f.input.value); });
    f.el.classList.add('date');
    return f;
  }

  function tileGlyph(name) {
    var svg = icon(name, 40, 'tile-glyph');
    svg.setAttribute('stroke-width', '1');
    return svg;
  }

  function tile(m, count) {
    var grad = 'var(--tile-' + (m.gradient || 'web') + ')';
    return h('a', { class: 'tile', href: m.route, onclick: m.onClick ? function (e) { e.preventDefault(); m.onClick(); } : null },
      h('span', { class: 'ti64', style: { '--tile-fill': grad } }, tileGlyph(m.icon), badge(count)),
      h('span', { class: 'tl' }, t(m.label)));
  }

  function tileGrid(mods, badges) {
    badges = badges || {};
    return h('div', { class: 'tiles' }, mods.map(function (m) { return tile(m, m.badge ? badges[m.badge] : 0); }));
  }

  function miniTile(m) {
    return h('span', { class: 'mini-tile', style: { background: 'var(--tile-' + (m.gradient || 'web') + ', var(--surface))' } }, icon(m.icon, 18));
  }

  var drawer = {
    entry: null,
    open: function () {
      if (drawer.entry) return;
      var panel = h('nav', { class: 'drawer', 'aria-label': t('Menu') });
      var wrap = h('div', { class: 'overlay drawer-wrap' }, scrim(function () { drawer.close(); }), panel);
      drawer.entry = {
        el: panel,
        close: function (silent) {
          var e = drawer.entry;
          if (!e) return;
          drawer.entry = null;
          pop(e);
          if (silent) wrap.remove();
          else animateOut(wrap, 'leaving', function () { wrap.remove(); });
        }
      };
      drawer.render(panel);
      layer.appendChild(wrap);
      push(drawer.entry);
      dragDismiss(panel, wrap, {
        axis: 'x',
        sign: -1,
        locked: function () { return false; },
        dismiss: function () { drawer.close(); }
      });
    },
    close: function () { if (drawer.entry) drawer.entry.close(); },
    render: function (panel) {
      var p = BK.profile || {};
      var masked = BK.mod('privacy');
      var name = masked ? BK.maskedName(p) : BK.user.name() || p.name || t('Bez účtu');
      var d = BK.user.data;
      var meta = masked ? '' : [d && d.Class && d.Class.Abbrev, p.schoolName || (d && d.SchoolOrganizationName)].filter(Boolean).join(' | ');
      var cur = BK.router.current();
      var go = function (route) {
        return function (e) {
          e.preventDefault();
          drawer.close();
          BK.go(route);
        };
      };
      var head = h('button', { type: 'button', class: 'drawer-head', onclick: function () { drawer.close(); profileSheet(); } },
        profileAvatar(BK.profile, 48),
        h('span', { class: 'dh-text' }, h('span', { class: 'dh-name' }, name), meta ? h('span', { class: 'dh-meta' }, meta) : null,
          oneTime(BK.profile) ? h('span', { class: 'dh-meta' }, t('Jednorázové přihlášení')) : null),
        icon('chevron-down', 20, 'chev'));
      var mods = (BK.visibleModules ? BK.visibleModules() : []).map(function (m) {
        var on = cur && cur.hash.indexOf(m.route) === 0;
        return h('a', { class: 'drow' + (on ? ' on' : ''), href: m.route, onclick: go(m.route) },
          miniTile(m), h('span', { class: 'drow-label' }, t(m.label)), badge(m.badge ? (BK.badges || {})[m.badge] : 0));
      });
      function link(route, glyph, label) {
        return h('a', { class: 'drow plain' + (cur && cur.hash.startsWith(route) ? ' on' : ''), href: route, onclick: go(route) },
          h('span', { class: 'drow-ic' }, icon(glyph, 22)), h('span', { class: 'drow-label' }, t(label)));
      }
      panel.textContent = '';
      panel.append(head, h('div', { class: 'drawer-list' },
        BK.mod('quickSwitcher') ? h('button', { type: 'button', class: 'drow plain', onclick: function () {
          drawer.close();
          BK.quickSwitcher();
        } }, h('span', { class: 'drow-ic' }, icon('search', 22)), h('span', { class: 'drow-label' }, 'QuickSwitcher')) : null,
        mods, h('div', { class: 'drawer-sep' }),
        link('#/mods', 'adjustments', 'Úpravy Baka'), link('#/nastaveni', 'settings', 'Nastavení')));
    }
  };

  function profileSheet() {
    var masked = BK.mod('privacy');
    var rows = (BK.profiles || []).filter(function (p) {
      return !oneTime(p) || (BK.profile && p.id === BK.profile.id);
    }).map(function (p) {
      var active = BK.profile && p.id === BK.profile.id;
      return row({
        lead: profileAvatar(p, 40, active),
        title: masked ? BK.maskedName(p) : p.name || p.username,
        meta: [oneTime(p) ? t('Jednorázové přihlášení') : null, !masked && p.className, !masked && p.schoolName].filter(Boolean).join(' | '),
        badge: p.unread,
        trailing: active ? icon('check', 20, 'pick-check') : h('span'),
        onClick: function () {
          s.close();
          if (!active && BK.switchProfile) BK.switchProfile(p.id);
        }
      });
    });
    var s = sheet({
      title: 'Účty',
      headAction: iconButton('settings', 'Účty', function () { s.close(); BK.go('#/ucty'); }),
      content: [
        rows.length ? h('div', { class: 'pick-list' }, rows) : h('p', { class: 'sheet-text' }, t('Seznam účtů je prázdný')),
        h('div', { class: 'sheet-links' },
          button({ label: 'Přidat nový profil', kind: 'secondary', icon: 'plus', onClick: function () { s.close(); BK.go('#/login?add=1'); } }))
      ]
    });
    return s;
  }

  function pullToRefresh() {
    var ind = h('div', { class: 'ptr' }, h('span', { class: 'ptr-disc' }, h('span', { class: 'ptr-spin' })));
    document.body.appendChild(ind);
    var start;
    var busy = false;
    function reset() {
      start = null;
      ind.classList.remove('armed', 'busy', 'pull');
      ind.style.transform = '';
    }
    function cancel() { if (start) reset(); }
    BK.events.on('route', cancel);
    BK.events.on('pause', cancel);
    window.addEventListener('touchcancel', cancel);
    window.addEventListener('touchstart', function (e) {
      cancel();
      if (busy || !canTrack(e) || window.scrollY > 0 || overlays.length ||
          document.body.dataset.shell === 'none' || document.body.classList.contains('locked') ||
          (BK.ios && document.documentElement.classList.contains('typing'))) return;
      if (e.target.closest(touchControls + ', .no-ptr, .hscroll, #dock') || scrolled(e.target, document.body)) return;
      start = e.touches[0];
    }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (!start) return;
      if (e.defaultPrevented || e.touches.length !== 1 || window.scrollY > 0 || overlays.length) return cancel();
      var dy = e.touches[0].clientY - start.clientY;
      var dx = Math.abs(e.touches[0].clientX - start.clientX);
      if (dy < 0 || (dx > 8 && dx > dy)) return cancel();
      var d = Math.min(96, dy * .5);
      ind.classList.toggle('pull', d > 3);
      ind.style.transform = 'translateY(' + d + 'px)' + (reducedMotion() ? '' : ' rotate(' + (d * 3) + 'deg)');
      ind.classList.toggle('armed', d >= 64);
    }, { passive: true });
    window.addEventListener('touchend', function (e) {
      if (!start) return;
      var end = e.changedTouches[0];
      if (e.touches.length || e.defaultPrevented || overlays.length || window.scrollY > 0 || !ind.classList.contains('armed') ||
          !end || end.identifier !== start.identifier || end.clientY - start.clientY < Math.max(128, Math.abs(end.clientX - start.clientX))) return cancel();
      start = null;
      busy = true;
      ind.classList.replace('armed', 'busy');
      ind.style.transform = 'translateY(64px)';
      BK.refresh().then(finish, finish);
      function finish() {
        busy = false;
        reset();
      }
    });
  }

  BK.ui = {
    init: init,
    mount: mount,
    setTitle: setTitle,
    setSubtitle: setSubtitle,
    setActions: setActions,
    setTabs: setTabs,
    icon: icon,
    iconButton: iconButton,
    avatar: avatar,
    profileAvatar: profileAvatar,
    button: button,
    card: card,
    section: section,
    row: row,
    list: list,
    tabs: tabs,
    reducedMotion: reducedMotion,
    swipe: swipe,
    segmented: segmented,
    chip: chip,
    tag: tag,
    empty: empty,
    errorState: errorState,
    errorText: errorText,
    offlineState: offlineState,
    skeleton: skeleton,
    field: field,
    checkbox: checkbox,
    toggle: toggle,
    slider: slider,
    select: select,
    dateField: dateField,
    sheet: sheet,
    dialog: dialog,
    confirmWrite: confirmWrite,
    toast: toast,
    tileGrid: tileGrid,
    miniTile: miniTile,
    drawer: drawer,
    closeTop: closeTop,
    closeAll: closeAll,
    html: function (raw) {
      var el = h('div', { class: 'bk-html' });
      el.innerHTML = BK.sanitize(raw);
      return el;
    },
    text: function (plain) {
      var el = h('div', { class: 'bk-html pre' });
      el.innerHTML = BK.sanitize.text(plain);
      return el;
    }
  };
})();
