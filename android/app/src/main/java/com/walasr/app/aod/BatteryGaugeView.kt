package com.walasr.app.aod

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.util.AttributeSet
import android.view.View

/**
 * Jauge de batterie dessinée : contour, plot, remplissage proportionnel au niveau
 * et éclair en charge. Teintes sobres adaptées à l'OLED.
 */
class BatteryGaugeView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null
) : View(context, attrs) {

    private val density = resources.displayMetrics.density
    private val strokePx = 1.4f * density

    private val outlinePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeWidth = strokePx
        color = 0xFF8C8375.toInt()
    }
    private val tipPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = 0xFF8C8375.toInt()
    }
    private val fillPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { style = Paint.Style.FILL }
    private val boltPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.FILL
        color = 0xFF000000.toInt()
    }

    private val body = RectF()
    private val inner = RectF()
    private val tip = RectF()
    private val bolt = Path()

    private var percent = 100
    private var charging = false

    fun setLevel(percent: Int, charging: Boolean) {
        val p = percent.coerceIn(0, 100)
        if (p == this.percent && charging == this.charging) return
        this.percent = p
        this.charging = charging
        invalidate()
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        setMeasuredDimension((26 * density).toInt(), (13 * density).toInt())
    }

    override fun onDraw(canvas: Canvas) {
        val tipW = 2.2f * density
        val half = strokePx / 2f
        body.set(half, half, width - tipW - half, height - half)
        val radius = 3f * density
        canvas.drawRoundRect(body, radius, radius, outlinePaint)

        tip.set(width - tipW, height * 0.3f, width.toFloat(), height * 0.7f)
        canvas.drawRoundRect(tip, density, density, tipPaint)

        fillPaint.color = when {
            charging -> 0xFF62B89A.toInt()
            percent <= 15 -> 0xFFE5484D.toInt()
            percent <= 30 -> 0xFFF5A524.toInt()
            else -> 0xFFCFAE68.toInt()
        }
        val pad = strokePx + 1.2f * density
        inner.set(pad, pad, body.right - pad + half, height - pad)
        val fillRight = inner.left + inner.width() * percent / 100f
        if (fillRight > inner.left) {
            val r = 1.6f * density
            canvas.drawRoundRect(inner.left, inner.top, fillRight, inner.bottom, r, r, fillPaint)
        }

        if (charging) {
            val cx = body.centerX()
            val cy = body.centerY()
            val u = height / 13f
            bolt.reset()
            bolt.moveTo(cx + 1.2f * u, cy - 4.2f * u)
            bolt.lineTo(cx - 2.6f * u, cy + 0.6f * u)
            bolt.lineTo(cx - 0.2f * u, cy + 0.6f * u)
            bolt.lineTo(cx - 1.2f * u, cy + 4.2f * u)
            bolt.lineTo(cx + 2.6f * u, cy - 0.6f * u)
            bolt.lineTo(cx + 0.2f * u, cy - 0.6f * u)
            bolt.close()
            canvas.drawPath(bolt, boltPaint)
        }
    }
}
