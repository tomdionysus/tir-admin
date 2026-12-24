//
// Tir Admin - The Administration Console
//
// Copyright (C) 2026 Tom Cully <mail@tomcully.com>
// Licensed under the GNU GPLv3 - see <https://www.gnu.org/licenses/gpl-3.0.html>
//

// The one inline script of the built page, which loads the console. The content policy trusts it by its
// hash, and through it whatever the console loads. It makes the element rather than importing: a
// hashed `import` is not trusted onwards by every browser. The entry's name is fixed, so neither this
// nor its hash, which the content policy holds, changes from one release to the next. Like the root it
// loads, it runs in the page and names what is there.

export const ENTRY = "console.js";

export const LOADER = 'const made=document.createElement("script");made.type="module";made.src="/console.js";document.head.append(made);';
