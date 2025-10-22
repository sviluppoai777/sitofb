"use client";

import type { UserWithLastAppointment } from '@/types';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { User as UserIcon, Mail, Phone, Calendar, RefreshCw, Search, KeyRound, UserCog, Plus, Loader2, MoreVertical } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useDebounce } from '@/hooks/use-debounce';
import { useQuery } from '@tanstack/react-query';
import { getRegisteredUsersWithLastAppointment } from '@/lib/firebaseService';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { createUserProfile, updateUserProfile } from '@/lib/firebaseService';
export default function UserManagementTable() {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 300);
  const { toast } = useToast();
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<UserWithLastAppointment | null>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Create form state
  const [newUid, setNewUid] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  // Edit form state
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const { data: users = [], isLoading, isFetching, refetch } = useQuery<UserWithLastAppointment[]>({
    queryKey: ['registeredUsersWithLastAppointment'],
    queryFn: getRegisteredUsersWithLastAppointment,
  });

  const filteredData = useMemo(() => {
    if (!debouncedSearchTerm) {
      return users;
    }
    return users.filter(user =>
      (user.fullName && user.fullName.toLowerCase().includes(debouncedSearchTerm.toLowerCase())) ||
      (user.email && user.email.toLowerCase().includes(debouncedSearchTerm.toLowerCase())) ||
      (user.phoneNumber && user.phoneNumber.includes(debouncedSearchTerm))
    );
  }, [users, debouncedSearchTerm]);

  const sortedData = useMemo(() => {
    return [...filteredData].sort((a, b) => {
        const dateA = a.createdAt ? a.createdAt.toDate().getTime() : 0;
        const dateB = b.createdAt ? b.createdAt.toDate().getTime() : 0;
        return dateB - dateA; // Sort descending, newest first
    });
  }, [filteredData]);

  return (
    <>
      <Card className="shadow-lg">
        <CardHeader>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
             <div>
                <CardTitle className="text-xl sm:text-2xl flex items-center">
                    <UserIcon className="mr-3 h-6 w-6 text-primary" />
                    Gestione Utenti Registrati
                </CardTitle>
                <CardDescription className="max-w-prose">
                    Visualizza tutti gli utenti registrati e gestisci le azioni rapide.
                </CardDescription>
             </div>
             <div className="flex flex-wrap items-center gap-2 md:justify-end">
               <Button onClick={() => setIsCreateOpen(true)}>
                 <Plus className="mr-2 h-4 w-4" /> Nuovo Utente
               </Button>
               <Button variant="ghost" size="icon" onClick={() => refetch()} disabled={isFetching}>
                 <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
               </Button>
             </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-6 relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Cerca per nome, email o telefono..."
              className="w-full md:w-1/2 lg:w-1/3 pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto border rounded-lg">
            {isLoading ? <p className="text-center py-4">Caricamento utenti...</p> : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead><UserIcon className="inline mr-1 h-4 w-4" />Nome Completo</TableHead>
                  <TableHead><Mail className="inline mr-1 h-4 w-4" />Email</TableHead>
                  <TableHead><Phone className="inline mr-1 h-4 w-4" />Telefono</TableHead>
                  <TableHead><Calendar className="inline mr-1 h-4 w-4" />Data Registrazione</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedData.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.fullName}{user.isBanned ? ' (Bannato)' : ''}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{user.phoneNumber || 'N/A'}</TableCell>
                    <TableCell>
                        {user.createdAt ? format(user.createdAt.toDate(), 'dd/MM/yyyy HH:mm', { locale: it }) : 'N/A'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Azioni">
                            <MoreVertical className="h-5 w-5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Azioni</DropdownMenuLabel>
                          <DropdownMenuItem
                            disabled={!user.email || resettingId === user.id}
                            onClick={async () => {
                              if (!user.email) return;
                              try {
                                setResettingId(user.id);
                                const response = await fetch('/api/admin/reset-password', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ email: user.email }),
                                });
                                const data = await response.json();
                                if (response.ok) {
                                  toast({ title: 'Email inviata', description: `Istruzioni inviate a ${user.email}.` });
                                } else {
                                  toast({ title: 'Errore invio email', description: data.error || 'Impossibile inviare l\'email di reset.', variant: 'destructive' });
                                }
                              } catch (err: any) {
                                toast({ title: 'Errore invio email', description: err?.message || 'Impossibile inviare l\'email di reset.', variant: 'destructive' });
                              } finally {
                                setResettingId(null);
                              }
                            }}
                          >
                            <KeyRound className="mr-2 h-4 w-4" /> Resetta password
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingUser(user);
                              setEditFullName(user.fullName ?? '');
                              setEditEmail(user.email ?? '');
                              setEditPhone(user.phoneNumber ?? '');
                              setIsEditOpen(true);
                            }}
                          >
                            <UserCog className="mr-2 h-4 w-4" /> Modifica
                          </DropdownMenuItem>
                          {/* Only two actions kept: reset password and edit */}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            )}
          </div>

          {/* Mobile list */}
          {!isLoading && (
            <div className="md:hidden flex flex-col gap-3">
              {sortedData.map((user) => (
                <Card key={user.id} className="overflow-hidden">
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold leading-tight">{user.fullName}{user.isBanned ? ' (Bannato)' : ''}</div>
                        <div className="text-xs text-muted-foreground break-all">{user.email}</div>
                      </div>
                      <div className="text-xs text-muted-foreground whitespace-nowrap">
                        {user.createdAt ? format(user.createdAt.toDate(), 'dd/MM/yy HH:mm', { locale: it }) : 'N/A'}
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      <div className="flex items-center gap-2"><Phone className="h-4 w-4" />{user.phoneNumber || 'N/A'}</div>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!user.email || resettingId === user.id}
                        onClick={async () => {
                          if (!user.email) return;
                          try {
                            setResettingId(user.id);
                            const response = await fetch('/api/admin/reset-password', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ email: user.email }),
                            });
                            const data = await response.json();
                            if (response.ok) {
                              toast({ title: 'Email inviata', description: `Istruzioni inviate a ${user.email}.` });
                            } else {
                              toast({ title: 'Errore invio email', description: data.error || 'Impossibile inviare l\'email di reset.', variant: 'destructive' });
                            }
                          } catch (err: any) {
                            toast({ title: 'Errore invio email', description: err?.message || 'Impossibile inviare l\'email di reset.', variant: 'destructive' });
                          } finally {
                            setResettingId(null);
                          }
                        }}
                      >
                        <KeyRound className="mr-2 h-4 w-4" /> Reset
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditingUser(user);
                          setEditFullName(user.fullName ?? '');
                          setEditEmail(user.email ?? '');
                          setEditPhone(user.phoneNumber ?? '');
                          setIsEditOpen(true);
                        }}
                      >
                        <UserCog className="mr-2 h-4 w-4" /> Modifica
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
           { !isLoading && sortedData.length === 0 && (
            <p className="text-muted-foreground text-center py-4">
                {searchTerm ? `Nessun utente trovato per "${searchTerm}".` : 'Nessun utente registrato trovato.'}
            </p>
           )}
        </CardContent>
      </Card>

      {/* Edit User Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Modifica Utente</DialogTitle>
            <DialogDescription>Aggiorna nome, email o telefono.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nome Completo</Label>
              <Input value={editFullName} onChange={(e) => setEditFullName(e.target.value)} placeholder="Mario Rossi" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="mario.rossi@esempio.com" />
            </div>
            <div className="space-y-2">
              <Label>Telefono</Label>
              <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+393331234567" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>Annulla</Button>
            <Button
              onClick={async () => {
                if (!editingUser) return;
                try {
                  setSaving(true);
                  await updateUserProfile(editingUser.id, {
                    fullName: editFullName,
                    email: editEmail,
                    phoneNumber: editPhone,
                  });
                  setIsEditOpen(false);
                  await refetch();
                  toast({ title: 'Modifica salvata', description: 'Le modifiche sono state salvate con successo.' });
                } catch (err: any) {
                  toast({ title: 'Errore', description: err?.message || 'Impossibile salvare le modifiche.', variant: 'destructive' });
                } finally {
                  setSaving(false);
                }
              }}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Salva
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* No delete/ban actions: only edit + reset password */}

      {/* Create User Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nuovo Utente</DialogTitle>
            <DialogDescription>
              Crea il profilo di un utente collegandolo a un UID esistente di Firebase Auth.
              Questa operazione non crea un account di autenticazione; per creare account usa l\'app mobile o la console Auth.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>UID (da Firebase Auth)</Label>
              <Input value={newUid} onChange={(e) => setNewUid(e.target.value)} placeholder="uid-auth" />
            </div>
            <div className="space-y-2">
              <Label>Nome Completo</Label>
              <Input value={newFullName} onChange={(e) => setNewFullName(e.target.value)} placeholder="Mario Rossi" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="mario.rossi@esempio.com" />
            </div>
            <div className="space-y-2">
              <Label>Telefono</Label>
              <Input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} placeholder="+393331234567" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Annulla</Button>
            <Button
              onClick={async () => {
                if (!newUid || !newFullName || !newEmail) {
                  toast({ title: 'Campi mancanti', description: 'UID, Nome ed Email sono obbligatori.', variant: 'destructive' });
                  return;
                }
                try {
                  setSaving(true);
                  await createUserProfile({ uid: newUid, fullName: newFullName, email: newEmail, phoneNumber: newPhone || undefined });
                  setIsCreateOpen(false);
                  setNewUid(''); setNewFullName(''); setNewEmail(''); setNewPhone('');
                  await refetch();
                  toast({ title: 'Creato', description: 'Profilo utente creato con successo.' });
                } catch (err: any) {
                  toast({ title: 'Errore', description: err?.message || 'Impossibile creare il profilo.', variant: 'destructive' });
                } finally {
                  setSaving(false);
                }
              }}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Crea
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
