"use client";

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Search, Plus, Minus, Edit, Award, TrendingUp, Users, Gift } from 'lucide-react';
import { 
  getAllLoyaltyCustomers, 
  searchLoyaltyCustomers,
  addLoyaltyPoints,
  redeemLoyaltyPoints,
  adjustLoyaltyPoints,
  initializeCustomerLoyalty,
  getLoyaltySettings,
  updateLoyaltySettings
} from '@/lib/loyaltyService';
import type { LoyaltyPoints, LoyaltySettings } from '@/types';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';

const TIER_COLORS = {
  bronze: 'bg-orange-900/20 text-orange-400 border-orange-400/50',
  silver: 'bg-gray-400/20 text-gray-300 border-gray-400/50',
  gold: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
  platinum: 'bg-purple-500/20 text-purple-300 border-purple-500/50'
};

const TIER_NAMES = {
  bronze: 'Bronzo',
  silver: 'Argento',
  gold: 'Oro',
  platinum: 'Platino'
};

export default function LoyaltyManager() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<LoyaltyPoints | null>(null);
  const [isPointsDialogOpen, setPointsDialogOpen] = useState(false);
  const [isSettingsDialogOpen, setSettingsDialogOpen] = useState(false);
  const [pointsAction, setPointsAction] = useState<'add' | 'redeem' | 'adjust'>('add');
  const [pointsAmount, setPointsAmount] = useState('');
  const [pointsReason, setPointsReason] = useState('');
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all customers
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['loyaltyCustomers'],
    queryFn: getAllLoyaltyCustomers
  });

  // Fetch settings
  const { data: settings } = useQuery({
    queryKey: ['loyaltySettings'],
    queryFn: getLoyaltySettings
  });

  // Mutations
  const addPointsMutation = useMutation({
    mutationFn: ({ userId, points, reason }: { userId: string; points: number; reason: string }) =>
      addLoyaltyPoints(userId, points, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyaltyCustomers'] });
      toast({ title: 'Punti aggiunti con successo!' });
      closePointsDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    }
  });

  const redeemPointsMutation = useMutation({
    mutationFn: ({ userId, points, reason }: { userId: string; points: number; reason: string }) =>
      redeemLoyaltyPoints(userId, points, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyaltyCustomers'] });
      toast({ title: 'Punti riscattati con successo!' });
      closePointsDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    }
  });

  const adjustPointsMutation = useMutation({
    mutationFn: ({ userId, points, reason }: { userId: string; points: number; reason: string }) =>
      adjustLoyaltyPoints(userId, points, reason, 'admin'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['loyaltyCustomers'] });
      toast({ title: 'Punti modificati con successo!' });
      closePointsDialog();
    },
    onError: (error: Error) => {
      toast({ title: 'Errore', description: error.message, variant: 'destructive' });
    }
  });

  // Filter customers
  const filteredCustomers = searchTerm
    ? customers.filter(c =>
        c.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.customerPhone.includes(searchTerm)
      )
    : customers;

  // Calculate stats
  const stats = {
    totalCustomers: customers.length,
    totalPoints: customers.reduce((sum, c) => sum + c.points, 0),
    avgPoints: customers.length > 0 ? Math.round(customers.reduce((sum, c) => sum + c.points, 0) / customers.length) : 0,
    byTier: {
      bronze: customers.filter(c => c.tier === 'bronze').length,
      silver: customers.filter(c => c.tier === 'silver').length,
      gold: customers.filter(c => c.tier === 'gold').length,
      platinum: customers.filter(c => c.tier === 'platinum').length
    }
  };

  const openPointsDialog = (customer: LoyaltyPoints, action: 'add' | 'redeem' | 'adjust') => {
    setSelectedCustomer(customer);
    setPointsAction(action);
    setPointsAmount('');
    setPointsReason('');
    setPointsDialogOpen(true);
  };

  const closePointsDialog = () => {
    setPointsDialogOpen(false);
    setSelectedCustomer(null);
    setPointsAmount('');
    setPointsReason('');
  };

  const handlePointsSubmit = () => {
    if (!selectedCustomer || !pointsAmount || !pointsReason) {
      toast({ title: 'Errore', description: 'Compila tutti i campi', variant: 'destructive' });
      return;
    }

    const points = parseInt(pointsAmount);
    if (isNaN(points) || points <= 0) {
      toast({ title: 'Errore', description: 'Inserisci un numero valido', variant: 'destructive' });
      return;
    }

    const payload = {
      userId: selectedCustomer.userId,
      points,
      reason: pointsReason
    };

    if (pointsAction === 'add') {
      addPointsMutation.mutate(payload);
    } else if (pointsAction === 'redeem') {
      redeemPointsMutation.mutate(payload);
    } else {
      adjustPointsMutation.mutate({ ...payload, points: pointsAction === 'adjust' ? points : -points });
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clienti Totali</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalCustomers}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Punti Totali</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalPoints.toLocaleString()}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Media Punti</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgPoints}</div>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clienti Platino</CardTitle>
            <Gift className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.byTier.platinum}</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Card */}
      <Card>
        <CardHeader>
          <CardTitle>Gestione Punti Fedeltà</CardTitle>
          <CardDescription>Visualizza e gestisci i punti fedeltà dei clienti</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Search */}
          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cerca per nome, email o telefono..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Contatti</TableHead>
                  <TableHead>Punti</TableHead>
                  <TableHead>Tier</TableHead>
                  <TableHead>Totale Guadagnato</TableHead>
                  <TableHead>Totale Riscattato</TableHead>
                  <TableHead className="text-right">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center">Caricamento...</TableCell>
                  </TableRow>
                ) : filteredCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center">Nessun cliente trovato</TableCell>
                  </TableRow>
                ) : (
                  filteredCustomers.map((customer) => (
                    <TableRow key={customer.userId}>
                      <TableCell className="font-medium">{customer.customerName}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{customer.customerEmail}</div>
                          <div className="text-muted-foreground">{customer.customerPhone}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-bold">
                          {customer.points} pts
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={TIER_COLORS[customer.tier]}>
                          {TIER_NAMES[customer.tier]}
                        </Badge>
                      </TableCell>
                      <TableCell>{customer.totalEarned}</TableCell>
                      <TableCell>{customer.totalRedeemed}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPointsDialog(customer, 'add')}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Aggiungi
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPointsDialog(customer, 'redeem')}
                            disabled={customer.points === 0}
                          >
                            <Minus className="h-4 w-4 mr-1" />
                            Riscatta
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openPointsDialog(customer, 'adjust')}
                          >
                            <Edit className="h-4 w-4 mr-1" />
                            Modifica
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Points Dialog */}
      <Dialog open={isPointsDialogOpen} onOpenChange={setPointsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pointsAction === 'add' && 'Aggiungi Punti'}
              {pointsAction === 'redeem' && 'Riscatta Punti'}
              {pointsAction === 'adjust' && 'Modifica Punti'}
            </DialogTitle>
            <DialogDescription>
              Cliente: {selectedCustomer?.customerName} - Punti attuali: {selectedCustomer?.points}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="points">Punti</Label>
              <Input
                id="points"
                type="number"
                min="1"
                value={pointsAmount}
                onChange={(e) => setPointsAmount(e.target.value)}
                placeholder="Inserisci numero di punti"
              />
            </div>
            
            <div>
              <Label htmlFor="reason">Motivo</Label>
              <Textarea
                id="reason"
                value={pointsReason}
                onChange={(e) => setPointsReason(e.target.value)}
                placeholder="Es: Bonus compleanno, Sconto applicato, ecc."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closePointsDialog}>Annulla</Button>
            <Button onClick={handlePointsSubmit}>Conferma</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
