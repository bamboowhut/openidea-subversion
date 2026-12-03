# Changelog

## 1.0.3

- Select GBK or GB18030 directly in the **Local Changes** diff toolbar. Changing the encoding reloads the current preview and also applies to diffs opened in the editor.
- Fix SVN repository imports and branch or tag copies for paths containing `@`, including URL-encoded `%40`.
- Show parent paths in flattened change lists and keep dialog fields usable in compact layouts.

## 1.0.2

- Keep unchanged lines aligned in long SVN diffs when edits are far apart, so the preview shows separate changes.
- Show a message when a comparison is too complex to preview safely.

## 1.0.1

- Drag changed files, directories, or multiple selected changes between changelists. The move dialog lets you choose an existing list or create one. Drop onto **Changes** to clear the assignment.
- Move a changed directory together with its versioned descendants in the same changelist. SVN stores file assignments, and the plugin stores directory assignments locally, including empty directories.
- Preselect the rows selected in **Local Changes** when opening the commit dialog, including selections across changelists. Use a changelist's context menu to commit or shelve that list directly.
- Keep the local changes tree and diff preview side by side in narrow tool windows. Resize the tree with the splitter and scroll horizontally to read long paths.
- Allow deletion of modified versioned files and unversioned files from **Local Changes** after confirmation. Directory deletion uses SVN's usual checks.

## 1.0.0

- Adapt the tool window and operation dialogs to compact layouts. Add keyboard navigation for tabs, keep dialog actions visible, and restore focus when closing a dialog.
- Share file and difference navigation between commit and shelve previews. Show the number of selected paths, retain the commit message after an error, and clear it after a successful commit.
- Improve embedded diffs with current-difference markers, inline change highlighting, aligned side-by-side rows, and synchronized vertical scrolling. Expose separate actions for inline previews and editor diffs.
- Add independent font size settings for the tool window and embedded diffs, both following OpenIDEA by default.
- Keep repository and incoming log details in sync with the visible revisions. Dismiss progress feedback when the user cancels an SVN operation.

## 0.1.15

- Fix **Commit File…** preselection and changelist lookup for files whose names differ only by case in a case-sensitive working copy.

## 0.1.14

- Sync the tool window and open plugin forms when the display language changes, without waiting for an SVN refresh.

## 0.1.13

- Added English and Simplified Chinese UI with an optional language override. Subversion follows the OpenIDEA display language by default.
- Added GitHub CI for Rust tests, web script syntax checks, and validation of the installable plugin package.
- Added English and Chinese documentation, contribution guidance, and issue and pull request templates.

## 0.1.12

- Working-copy operations, repository browsing, diffs, history, annotations, shelves, and conflict resolution.
