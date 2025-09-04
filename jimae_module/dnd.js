;(function ($, window, document, undefined) {
    // ドラッグ・アンド・ドロップ状況を管理するモジュール
    var DndStatus = (function() {
        var isDragging;

        var getIsDragging = function() {
            return isDragging;
        }

        var setIsDraggingEnable = function() {
            isDragging = true;
        }

        var setIsDraggingDisable = function() {
            isDragging = false;
        }

        var initialize = function() {
            isDragging = setIsDraggingDisable();
        }

        initialize();

        return {
            getIsDragging: getIsDragging,
            setIsDraggingEnable: setIsDraggingEnable,
            setIsDraggingDisable: setIsDraggingDisable
        }
    }());

    // デバイスごとに最適なポインターイベントを管理するモジュール
    var PointerEvent = (function() {
        var start, move, end;
        
        // ポインターイベントを判定
        var checkAvailablePointerEvent = function() {
            var ua = navigator.userAgent.toLowerCase();
            if (ua.indexOf('iphone') !== -1 || ua.indexOf('ipad') !== -1 || ua.indexOf('ipod') !== -1 || ua.indexOf('android') !== -1) {
                // touch系デバイス
                start = 'touchstart';
                move = 'touchmove';
                end = 'touchend';
            } else {
                // 非touch系デバイスならponterEventに対応しているかどうかで分岐
                start = window.PointerEvent ? 'pointerdown' : 'mousedown';
                move = window.PointerEvent ? 'pointermove' : 'mousemove';
                end = window.PointerEvent ? 'pointerup' : 'mouseup';
            }
        }

        var getStart = function() {
            return start;
        }

        var getMove = function() {
            return move;
        }

        var getEnd = function() {
            return end;
        }

        var initialize = function() {
            checkAvailablePointerEvent();
        }

        initialize();

        return {
            getStart: getStart,
            getMove: getMove,
            getEnd: getEnd
        }
    }());

    // 各座標を管理するモジュール
    // deps: PointerEventモジュール
    var Coordinates = (function(pointer) {
        var pointerCoordinates, relativeCoordinates, startCoordinates;

        var getPointerCoordinates = function() {
            return pointerCoordinates;
        }

        var getRelativeCoordinates = function() {
            return relativeCoordinates;
        }

        var getStartCoordinates = function() {
            return startCoordinates;
        }

        // ポインターの絶対座標を更新
        // deps: MouseEvent | TouchEvent
        var updatePointerCoordinates = function(e) {
            if (pointer.getStart() === 'touchstart') {
                pointerCoordinates.x = e.originalEvent.touches[0].pageX ? e.originalEvent.touches[0].pageX : e.pageX;
                pointerCoordinates.y = e.originalEvent.touches[0].pageY ? e.originalEvent.touches[0].pageY : e.pageY;
            } else {
                pointerCoordinates.x = e.originalEvent.pageX ? e.originalEvent.pageX : e.pageX;
                pointerCoordinates.y = e.originalEvent.pageY ? e.originalEvent.pageY : e.pageY;
            }
        }

        // draggable要素内での相対座標を更新
        // deps: draggable要素
        var updateRelativeCoordinates = function(menuElement) {
            var rect = menuElement.getBoundingClientRect();

            // スクロール量を考慮
            var scrollX = Math.round($(window).scrollLeft());
            var scrollY = Math.round($(window).scrollTop());
            relativeCoordinates.x = Math.round(pointerCoordinates.x - (rect.left + scrollX));
            relativeCoordinates.y = Math.round(pointerCoordinates.y - (rect.top + scrollY));
        }

        // ドラッグ開始時点の座標をsync
        var syncStartCorrdinatesByPointer = function() {
            startCoordinates.x = pointerCoordinates.x;
            startCoordinates.y = pointerCoordinates.y;
        }

        // draggable要素のleft,top値を返却
        var getDraggableElementCoordinates = function() {
            var positionX = pointerCoordinates.x - relativeCoordinates.x;
            var contentsWidth = Math.max.apply( null, [window.innerWidth, document.body.clientWidth , document.body.scrollWidth, document.documentElement.scrollWidth, document.documentElement.clientWidth] );
            var maxX = contentsWidth - 200;
            if(positionX < 0) {
                positionX = 0;
            }else if(positionX > maxX){
                positionX = maxX;
            }

            var positionY = pointerCoordinates.y - relativeCoordinates.y;
            var contentsHeight = Math.max.apply( null, [window.innerHeight, document.body.clientHeight , document.body.scrollHeight, document.documentElement.scrollHeight, document.documentElement.clientHeight] );
            var maxY = contentsHeight - 200;
            if(positionY < 0) {
                positionY = 0;
            }else if(positionY > maxY){
                positionY = maxY;
            }

            return {
                x: positionX,
                y: positionY
            }
        }

        // クリックなのかドラッグなのか判定して返す
        var getPressFlag = function() {
            // 開始地点の座標と移動後の座標にほぼ差異がないならメニューを開く
            var sumStart = startCoordinates.x + startCoordinates.y;
            var sumCurrent = pointerCoordinates.x + pointerCoordinates.y;

            if(Math.abs(sumStart - sumCurrent) < 5) {
                return true;
            }

            return false;
        }

        var initialize = function() {
            // 現在のポインター座標
            pointerCoordinates = {x: 0, y: 0};

            // draggable要素の左上を0地点とした相対座標
            relativeCoordinates = {x: 0, y: 0};

            // drag開始時点のポインター座標
            startCoordinates = {x: 0, y: 0};
        }

        initialize();

        return {
            getPointerCoordinates: getPointerCoordinates,
            getRelativeCoordinates: getRelativeCoordinates,
            getStartCoordinates: getStartCoordinates,
            updatePointerCoordinates: updatePointerCoordinates,
            updateRelativeCoordinates: updateRelativeCoordinates,
            syncStartCorrdinatesByPointer: syncStartCorrdinatesByPointer,
            getDraggableElementCoordinates: getDraggableElementCoordinates,
            getPressFlag: getPressFlag
        }
        
    }(PointerEvent));

    $(function () {
        // 動かせるメニュー要素
        var $movableMenu = $('#movableMenu');

        // ドラッグ中フラグを初期化
        DndStatus.setIsDraggingDisable();

        $movableMenu.on(PointerEvent.getStart(), function (e) {
            e.preventDefault();

            // ポインタ・相対座標更新
            Coordinates.updatePointerCoordinates(e);
            Coordinates.updateRelativeCoordinates(this);

            // 開始地点の座標を保存
            Coordinates.syncStartCorrdinatesByPointer();

            // ドラッグ開始
            DndStatus.setIsDraggingEnable();

            // ドラッグclass付与
            $movableMenu.addClass('is-dragging');
        });

        if(PointerEvent.getStart === 'touchstart') {
            document.addEventListener(PointerEvent.getMove(), function(e) {
                if (DndStatus.getIsDragging()) {
                    e.preventDefault();
                }
            }, {passive: false})
        }

        $(document).on(PointerEvent.getMove(), function (e) {
            if (DndStatus.getIsDragging()) {
                //e.preventDefault();

                // ポインタ座標更新
                Coordinates.updatePointerCoordinates(e);

                // draggable要素の座標取得
                var menuCoordinates = Coordinates.getDraggableElementCoordinates();

                // メニュー要素の位置移動
                $movableMenu.css({
                    left: menuCoordinates.x,
                    top: menuCoordinates.y
                });
            }
        });

        $(document).on(PointerEvent.getEnd(), function (e) {
            if(DndStatus.getIsDragging() && Coordinates.getPressFlag()) {
                console.log('menu open');
            }
            // ドラッグ終了
            DndStatus.setIsDraggingDisable();

            // ドラッグclass剥がす
            $movableMenu.removeClass('is-dragging');
        });
    });
}(jQuery, this, this.document));
