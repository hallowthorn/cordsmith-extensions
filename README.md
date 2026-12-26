# Cordsmith extensions

The list that Cordsmith's **Browse published** page reads.

## Publish an extension

In Cordsmith, open your extension and press **Publish**. GitHub opens with your code. Commit it, or send the pull request if you don't own this repo. Once it's merged, `index.json` rebuilds itself and the extension appears in Browse a few minutes later.

## Reviewing a pull request

The check covers the header, the version and the syntax, and flags new network access, author changes and code that looks hidden. It can't tell you whether an extension is safe, so read the code before merging. Extensions can see text typed between their trigger characters, and can put text in the message box.
