/** What a piece is for, as the line after its title. Nothing when the title already says it. */
export function heading(piece, { forces, splitTitle }) {
	const { latin, persian } = splitTitle(piece.title);
	const what = forces(piece);
	return { latin, persian, what, line: piece.format || (/ for /.test(latin) || latin === what ? '' : `for ${what}`) };
}
