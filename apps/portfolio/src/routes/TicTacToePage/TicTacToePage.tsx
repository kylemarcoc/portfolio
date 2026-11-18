import { useCallback } from 'react';
import { useInRouterContext, useSearchParams } from 'react-router-dom';
import { PageContainer } from '@/shared/components/PageContainer';
import { TicTacToeGame } from '@/features/tic-tac-toe';

function TicTacToeGameWithRouterParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRoomCode = searchParams.get('room');

  const handleRoomCodeChange = useCallback(
    (roomCode: string | null) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (roomCode) {
            next.set('room', roomCode);
          } else {
            next.delete('room');
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  return (
    <TicTacToeGame initialRoomCode={initialRoomCode} onRoomCodeChange={handleRoomCodeChange} />
  );
}

export default function TicTacToePage() {
  const inRouter = useInRouterContext();

  return (
    <PageContainer className="relative isolate">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="motion-drift absolute -left-48 -top-52 h-[32rem] w-[32rem] rounded-full bg-ui-accent/15 blur-3xl" />
        <div className="motion-drift [animation-delay:-9s] absolute -right-52 top-[35%] h-[34rem] w-[34rem] rounded-full bg-ui-accent/10 blur-3xl" />
      </div>
      {inRouter ? <TicTacToeGameWithRouterParams /> : <TicTacToeGame />}
    </PageContainer>
  );
}
