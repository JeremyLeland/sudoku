import { GameCanvas } from './GameCanvas.js';
import * as Util from './Util.js';

const board = [
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0,
];

// TODO: Would it make more sense to get an entire array of availability at once?
//       Seems like we're duplicating a lot of work here, and have a more complicated structure

function availableAt( board, col, row ) {
  if ( board[ col + row * 9 ] ) {
    return null;
  }
  else {
    const numbers = new Set( [ 1, 2, 3, 4, 5, 6, 7, 8, 9 ] );

    for ( let r = 0; r < 9; r++ ) {
      numbers.delete( board[ col + r * 9 ] );
    }

    for ( let c = 0; c < 9; c++ ) {
      numbers.delete( board[ c + row * 9 ] );
    }

    const boxCol = Math.floor( col / 3 ) * 3;
    const boxRow = Math.floor( row / 3 ) * 3;

    for ( let r = 0; r < 3; r++ ) {
      for ( let c = 0; c < 3; c++ ) {
        numbers.delete( board[ boxCol + c + ( boxRow + r ) * 9 ] );
      }
    }

    return Array.from( numbers );
  }
}

// Find next grid space to fill in (should have fewest possible spots)
function getNextMoves( board ) {
  let lowestAvail = 9;
  const nextMoves = [];

  for ( let row = 0; row < 9; row++ ) {
    for ( let col = 0; col < 9; col++ ) {
      const avail = availableAt( board, col, row );

      if ( !avail ) {
        continue;
      }

      if ( avail.length < lowestAvail ) {
        lowestAvail = avail.length;
        nextMoves.splice( 0 );
      }

      if ( avail.length == lowestAvail ) {
        nextMoves.push( {
          avail: avail,
          col: col,
          row: row,
        } );
      }
    }
  }

  return nextMoves;
}

let tries = 0;

function doMove( board ) {

  if ( ++tries > 1e5 ) {
    console.error( `bailing after ${ tries } tries!` );
    throw Exception;
  }

  const moves = Util.shuffle( getNextMoves( board ) );

  if ( moves.length == 0 ) {
    console.log( 'NO MOVES LEFT!!!' );
    return !board.includes( 0 );
  }

  // Try just picking one move here when cells are tied

  // for ( let i = 0; i < moves.length; i ++ ) {
    // const move = moves[ i ];

    const move = Util.randomFrom( moves );

    // console.log( `trying possible moves at ${ move.col },${ move.row }`);

    const index = move.col + move.row * 9;
    const avail = Util.shuffle( move.avail );   // NOTE: shuffles in place

    for ( let j = 0; j < avail.length; j ++ ) {
      const number = avail[ j ];

      board[ index ] = number;

      if ( doMove( board ) ) {
        return true;
      };

      board[ index ] = 0;
    }

    // console.log( `clearing ${ move.col },${ move.row } to try another move` );
  // }

  // console.log( 'exhausted all possible moves, going back a level' );
  return false;
}

try {
  doMove( board );
}
catch {
}

console.log( 'tries = ', tries );

const gameCanvas = new GameCanvas();
gameCanvas.backgroundColor = 'tan';
gameCanvas.letterbox = false;

gameCanvas.setBounds( 0, 0, 9, 9 );

// TODO: More plesant colors on the eyes
const colors = [ 'red', 'orange', 'yellow', 'green', 'blue', 'purple', 'brown', 'gray', 'black' ];

gameCanvas.draw = ( ctx ) => {

  const nextMoves = getNextMoves( board );

  ctx.strokeStyle = 'black';
  ctx.lineWidth = 0.01;

  ctx.textBaseline = 'hanging';   // 'middle' doesn't work in firefox
  ctx.textAlign = 'center';

  for ( let row = 0; row < 9; row++ ) {
    for ( let col = 0; col < 9; col++ ) {
      ctx.strokeRect( col, row, 1, 1 );

      const index = col + row * 9;
      const value = board[ index ];

      if ( value > 0 ) {
        ctx.font = '1px Arial';
        ctx.fillStyle = colors[ value - 1 ];
        ctx.fillText( value, col + 0.5, row + 0.25 );
      }
      else {
        if ( nextMoves.find( e => e.col === col && e.row === row ) ) {
          ctx.fillStyle = '#fa48';
          ctx.fillRect( col, row, 1, 1 );
        }

        const available = availableAt( board, col, row );

        if ( available.length === 0 ) {
          ctx.fillStyle = '#f008';
          ctx.fillRect( col, row, 1, 1 );
        }

        ctx.font = '0.3px Arial';
        for ( let num = 0; num < 9; num++ ) {
          const r = Math.floor( num / 3 );
          const c = num % 3;

          ctx.fillStyle = available.includes( num + 1 ) ? 'black' : 'gray';
          ctx.fillText( num + 1, col + ( c + 0.5 ) / 3, row + ( r + 0.25 ) / 3 );
        }
      }
    }
  }

  ctx.lineWidth = 0.04;
  for ( let row = 0; row < 3; row++ ) {
    for ( let col = 0; col < 3; col++ ) {
      ctx.strokeRect( col * 3, row * 3, 3, 3 );
    }
  }
}

let cursorCol = 0, cursorRow = 0;

gameCanvas.pointerMove = ( m ) => {
  cursorCol = Math.max( 0, Math.min( 9 - 1, Math.floor( m.x ) ) );
  cursorRow = Math.max( 0, Math.min( 9 - 1, Math.floor( m.y ) ) );
}

document.addEventListener( 'keydown', e => {
  // Choose a random next move
  if ( e.key === ' ' ) {
    const moves = Util.shuffle( getNextMoves( board ) );

    const move = moves[ 0 ];
    const index = move.col + move.row * 9;

    const avail = Util.shuffle( move.avail );   // NOTE: shuffles in place

    board[ index ] = avail[ 0 ];

    gameCanvas.redraw();
    return;
  }

  // Specify a number for grid space (or clear with 0)
  const num = parseInt( e.key );

  if ( num === undefined ) {
    return;
  }
  else if ( num === 0 || availableAt( board, cursorCol, cursorRow )?.includes( num ) ) {
    board[ cursorCol + cursorRow * 9 ] = num;
    gameCanvas.redraw();
  }
} );