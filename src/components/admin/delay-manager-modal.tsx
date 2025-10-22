
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import type { Barber } from '@/types';
import { useToast } from "@/hooks/use-toast";

const delaySchema = z.object({
  delayMinutes: z.coerce
    .number()
    .int("I minuti devono essere un numero intero."),
});

type DelayFormValues = z.infer<typeof delaySchema>;

interface DelayManagerModalProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSave: (delayMinutes: number) => void;
  barber: Barber;
  currentDelay: number;
}

export default function DelayManagerModal({
  isOpen,
  onOpenChange,
  onSave,
  barber,
  currentDelay,
}: DelayManagerModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<DelayFormValues>({
    resolver: zodResolver(delaySchema),
    defaultValues: {
      delayMinutes: currentDelay || 0,
    },
  });

  // Update default values if the modal is reopened for the same barber with a new delay
  useEffect(() => {
    form.reset({
      delayMinutes: currentDelay || 0,
    });
  }, [currentDelay, isOpen, form]);

  async function onSubmit(data: DelayFormValues) {
    setIsSubmitting(true);
    onSave(data.delayMinutes);
    // onSave will handle closing the modal on success
    setIsSubmitting(false);
  }

  const handleResetDelay = () => {
    form.setValue('delayMinutes', 0);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gestione Ritardo/Anticipo - {barber.name}</DialogTitle>
          <DialogDescription>
             Imposta un <span className="font-semibold">ritardo</span> o un <span className="font-semibold">anticipo</span> per oggi.
            <span className="font-semibold block mt-1">Valore attuale: {currentDelay} minuti.</span>
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="delayMinutes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ritardo/Anticipo (minuti)</FormLabel>
                  {/* Anteprima stato */}
                  <div className="mb-2">
                    {field.value !== 0 ? (
                      <Badge variant="outline" className={field.value > 0 ? "text-red-600 border-red-600" : "text-green-600 border-green-600"}>
                        {field.value > 0 ? `Ritardo di ${field.value} min` : `Anticipo di ${Math.abs(field.value)} min`}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Nessun ritardo/anticipo</Badge>
                    )}
                  </div>

                  {/* Slider bidirezionale */}
                  <div className="py-2">
                    <Slider
                      min={-60}
                      max={60}
                      step={5}
                      value={[Number(field.value) || 0]}
                      onValueChange={(val) => field.onChange(val[0] ?? 0)}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>-60</span>
                      <span>0</span>
                      <span>+60</span>
                    </div>
                  </div>

                  {/* Preset rapidi */}
                  <div className="flex flex-wrap gap-2 mt-2">
                    {[-30, -15, -10, -5, 0, 5, 10, 15, 30].map((p) => (
                      <Button key={p} type="button" size="sm" variant={p === field.value ? "default" : "secondary"} onClick={() => field.onChange(p)}>
                        {p > 0 ? `+${p}` : `${p}`}
                      </Button>
                    ))}
                  </div>

                  {/* Input numerico con controlli +/- */}
                  <div className="flex items-center gap-2 mt-3">
                    <Button type="button" size="icon" variant="outline" onClick={() => field.onChange((Number(field.value) || 0) - 1)}>-</Button>
                    <FormControl>
                      <Input type="number" inputMode="numeric" step={1} placeholder="Es. 15" {...field} />
                    </FormControl>
                    <Button type="button" size="icon" variant="outline" onClick={() => field.onChange((Number(field.value) || 0) + 1)}>+</Button>
                    <Button type="button" variant="secondary" onClick={handleResetDelay} className="ml-auto">Azzera</Button>
                  </div>

                  <FormDescription className="mt-1">
                    Esempi: 15 = ritardo di 15 minuti, -10 = anticipo di 10 minuti.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">Annulla</Button>
              </DialogClose>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salva
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
