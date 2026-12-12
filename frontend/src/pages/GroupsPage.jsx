import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, UserPlus, Users } from "lucide-react";

import {
  EmptyState,
  ErrorAlert,
  GroupRow,
  ListSkeleton,
  PageHeader,
} from "@/components/Lists";
import { CreateGroupDialog, JoinGroupDialog } from "@/components/Modals";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { loadGroupsWithDetails, useLoader } from "@/data";

export default function GroupsPage() {
  const navigate = useNavigate();
  const { data: groups, error, reload } = useLoader(loadGroupsWithDetails);
  const [dialog, setDialog] = useState(null); // "create" | "join"
  const openGroup = (g) => navigate(`/dashboard/groups/${g.id}`);

  return (
    <>
      <PageHeader
        eyebrow="Groups"
        title="Your groups"
        description="Everyone you split costs with, in one place."
      >
        <Button variant="outline" size="lg" onClick={() => setDialog("join")}>
          <UserPlus /> Join group
        </Button>
        <Button size="lg" onClick={() => setDialog("create")}>
          <Plus /> New group
        </Button>
      </PageHeader>

      <ErrorAlert error={error} onRetry={reload} />

      <Card>
        <CardContent>
          {!groups ? (
            <ListSkeleton />
          ) : groups.length === 0 ? (
            <EmptyState icon={Users} title="No groups yet">
              Create one, or join with an invite code from a friend.
            </EmptyState>
          ) : (
            <ul>
              {groups.map((group) => (
                <GroupRow key={group.id} group={group} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {dialog === "create" && (
        <CreateGroupDialog
          onClose={() => setDialog(null)}
          onCreated={openGroup}
        />
      )}
      {dialog === "join" && (
        <JoinGroupDialog onClose={() => setDialog(null)} onJoined={openGroup} />
      )}
    </>
  );
}
