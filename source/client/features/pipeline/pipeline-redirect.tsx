import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router';
import { pipelinePath } from '#source/client/paths';

export function PipelineRedirect(): ReactNode {
  const { groupId = '' } = useParams();
  return <Navigate replace to={pipelinePath(groupId)} />;
}
