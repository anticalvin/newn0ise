//! Await a buffer mapping on both native and the web. Native blocks in `device.poll`; on the web the browser resolves the
//! mapping from its event loop and wakes the future.
use std::future::Future;
use std::pin::Pin;
use std::sync::{Arc, Mutex};
use std::task::{Context, Poll, Waker};

#[derive(Default)]
struct Shared {
    result: Option<Result<(), wgpu::BufferAsyncError>>,
    waker: Option<Waker>,
}
struct MapFuture(Arc<Mutex<Shared>>);
impl Future for MapFuture {
    type Output = Result<(), wgpu::BufferAsyncError>;
    fn poll(self: Pin<&mut Self>, cx: &mut Context<'_>) -> Poll<Self::Output> {
        let mut s = self.0.lock().unwrap();
        match s.result.take() {
            Some(r) => Poll::Ready(r),
            None => {
                s.waker = Some(cx.waker().clone());
                Poll::Pending
            }
        }
    }
}
pub async fn map_read(
    device: &wgpu::Device,
    buffer: &wgpu::Buffer,
    bytes: u64,
) -> Result<Vec<u8>, String> {
    let shared = Arc::new(Mutex::new(Shared::default()));
    let s2 = shared.clone();
    buffer
        .slice(..bytes)
        .map_async(wgpu::MapMode::Read, move |r| {
            let mut s = s2.lock().unwrap();
            s.result = Some(r);
            if let Some(w) = s.waker.take() {
                w.wake();
            }
        });
    #[cfg(not(target_arch = "wasm32"))]
    {
        device.poll(wgpu::Maintain::Wait);
    }
    #[cfg(target_arch = "wasm32")]
    {
        let _ = device;
    }
    MapFuture(shared)
        .await
        .map_err(|e| format!("readback failed: {e}"))?;
    let data = buffer.slice(..bytes).get_mapped_range().to_vec();
    buffer.unmap();
    Ok(data)
}
