"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Copy, CheckCircle } from 'lucide-react';
import Link from 'next/link';

export default function DirectUpdatePage() {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const firebaseCommands = `
// Apri la console del browser su Firebase Console -> Firestore
// Vai su "Barbers" collection e esegui questi comandi nella console:

// Francesco (op1)
firebase.firestore().collection('barbers').doc('op1').update({
  workingHours: {
    tuesday: { start: "12:00", end: "19:30" },
    wednesday: { start: "12:00", end: "19:30" },
    thursday: { start: "12:00", end: "19:30" },
    friday: { start: "12:00", end: "19:30" },
    saturday: { start: "07:00", end: "18:00" }
  }
});

// Giuseppe (op2)
firebase.firestore().collection('barbers').doc('op2').update({
  workingHours: {
    tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    saturday: { start: "07:00", end: "18:00" }
  }
});

// Walter (op3)
firebase.firestore().collection('barbers').doc('op3').update({
  workingHours: {
    tuesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    wednesday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    thursday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    friday: { start: "07:00", end: "11:00", breakStart: "11:00", breakEnd: "15:30" },
    saturday: { start: "07:00", end: "18:00" }
  }
});
`.trim();

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(firebaseCommands);
      setCopied(true);
      toast({
        title: "Copiato!",
        description: "I comandi sono stati copiati negli appunti.",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Errore",
        description: "Impossibile copiare negli appunti.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="flex justify-start">
        <Button variant="outline" asChild>
          <Link href="/admin">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Torna alla Dashboard
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Aggiornamento Manuale Orari Barbieri</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h3 className="font-semibold text-yellow-800 mb-2">Istruzioni:</h3>
            <ol className="list-decimal list-inside space-y-2 text-sm text-yellow-700">
              <li>Vai su <strong>Firebase Console</strong> → <strong>Firestore Database</strong></li>
              <li>Apri la <strong>Console del browser</strong> (F12)</li>
              <li>Copia i comandi qui sotto e incollali nella console</li>
              <li>Premi Invio per eseguire ogni comando</li>
            </ol>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Walter</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>7:00 - 11:00, 15:30 - 19:00</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Giuseppe</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>7:00 - 11:00, 15:30 - 19:00</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Francesco</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><strong>Martedì - Venerdì:</strong></p>
                  <p>12:00 - 19:30</p>
                  <p><strong>Sabato:</strong></p>
                  <p>7:00 - 18:00</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Comandi Firebase:</h3>
              <Button 
                onClick={copyToClipboard}
                variant="outline"
                size="sm"
              >
                {copied ? (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                    Copiato!
                  </>
                ) : (
                  <>
                    <Copy className="mr-2 h-4 w-4" />
                    Copia Comandi
                  </>
                )}
              </Button>
            </div>
            
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
              <pre className="text-sm whitespace-pre-wrap">{firebaseCommands}</pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
