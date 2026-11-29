import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { buyerApi } from '../../services/buyerApi';
import { Button } from '../../components/ui/button';
import { Card, CardContent } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Loader2, Package, Filter, CheckCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const fetchOrders = useCallback(async (silent = false) => {
    try {
      const statusParam = statusFilter === 'ALL' ? undefined : statusFilter;
      const data = await buyerApi.getOrders(0, 50, statusParam);
      const orderList = Array.isArray(data) ? data : (data?.content || []);
      setOrders(orderList);
    } catch (err) {
      if (!silent) console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      void fetchOrders(false);
    }, 0);
    const timer = setInterval(() => {
      void fetchOrders(true);
    }, 4000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [fetchOrders]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'QUOTE_ACCEPTED': return 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
      case 'PENDING_PAYMENT':
      case 'PAYMENT_PENDING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'CONFIRMED':
      case 'PAID': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'PROCESSING': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'PACKED': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'SHIPPED':
      case 'DISPATCHED':
      case 'IN_TRANSIT': return 'bg-sky-100 text-sky-800 border-sky-200';
      case 'CUSTOMS': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'DELIVERED': return 'bg-green-100 text-green-800 border-green-200';
      case 'CANCELLED': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-heading font-bold">Orders</h2>
          <p className="text-muted-foreground mt-1">Track and manage your active orders.</p>
        </div>
        <div className="flex gap-4 w-full md:w-auto">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="QUOTE_ACCEPTED">Awaiting Acceptance</SelectItem>
              <SelectItem value="PAYMENT_PENDING">Pending Payment</SelectItem>
              <SelectItem value="PAID">Paid</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="PACKED">Packed</SelectItem>
              <SelectItem value="DISPATCHED">Dispatched</SelectItem>
              <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
              <SelectItem value="CUSTOMS">Customs</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div>
      ) : (
        <div className="space-y-4">
          {orders.map(o => (
            <Card 
              key={o.id} 
              className="cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => navigate(`/buyer/orders/${o.id}`)}
            >
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-primary/10 text-primary rounded-lg">
                      <Package className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">Order #{o.orderNumber || o.id.split('-')[0].toUpperCase()}</h3>
                      <p className="text-sm text-muted-foreground">
                        Placed on {new Date(o.createdAt).toLocaleDateString()}
                      </p>
                      <div className="mt-2 text-sm">
                        {o.totalAmount && (
                          <span className="font-medium">
                            Total: {o.currencyCode} {o.totalAmount.toLocaleString()}
                          </span>
                        )}
                        {o.quotationId && (
                          <span className="ml-4 text-muted-foreground">
                            Ref: Quotation #{o.quotationId.split('-')[0].toUpperCase()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant="outline" className={getStatusColor(o.status)}>
                      {o.status === 'QUOTE_ACCEPTED' ? 'Awaiting Acceptance' : o.status?.replace('_', ' ')}
                    </Badge>
                    {['DISPATCHED', 'IN_TRANSIT', 'CUSTOMS'].includes(o.status) && (
                      <Button
                        size="sm"
                        disabled={confirmingId === o.id}
                        className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={async (e) => {
                          e.stopPropagation();
                          const notes = window.prompt('Confirm delivery notes:', 'Consignment received cleanly');
                          if (notes === null) return;
                          try {
                            setConfirmingId(o.id);
                            await buyerApi.confirmOrderDelivered(o.id, notes);
                            await fetchOrders(false);
                          } catch (err: any) {
                            alert(err.response?.data?.message || 'Unable to confirm delivery');
                          } finally {
                            setConfirmingId(null);
                          }
                        }}
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1" />
                        {confirmingId === o.id ? 'Confirming...' : 'Confirm Delivered'}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {orders.length === 0 && (
            <div className="py-12 text-center border rounded-xl border-dashed bg-muted/20">
              <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium">No orders found</h3>
              <p className="text-sm text-muted-foreground mt-1">You don't have any orders matching the current filters.</p>
              <Button variant="outline" className="mt-4" onClick={() => navigate('/buyer/quotations')}>
                Go to Quotations
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
