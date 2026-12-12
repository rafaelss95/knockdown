import { styleRule } from '#source/checks/stylelint/style-rule';

export const commentRule = styleRule('comment-free', (root, report) => {
  root.walkComments((comment) => {
    report({
      fix: () => {
        comment.remove();
      },
      message: 'Remove the comment, since style sheets keep no comments',
      node: comment,
    });
  });
});
